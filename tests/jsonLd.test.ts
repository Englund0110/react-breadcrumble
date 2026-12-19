import { afterEach, describe, expect, test, vi } from "vitest";
import { buildBreadcrumbJsonLd } from "../src/jsonLd";
import type { Breadcrumb } from "../src/types";
import { buildBreadcrumbTrail } from "../src/utils";
import { definitions } from "./fixtures";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const mockWarn = () =>
  vi.spyOn(console, "warn").mockImplementation(() => undefined);

// A post section and its comments, with `*` in their paths
const wildcards: Breadcrumb[] = [
  { path: "/posts/{postId}", label: "Post" },
  { path: "/posts/{postId}/*", label: "Section", parent: "/posts/{postId}" },
  {
    path: "/posts/{postId}/*/comments",
    label: "Comments",
    parent: "/posts/{postId}/*",
  },
];

const items = (jsonLd: ReturnType<typeof buildBreadcrumbJsonLd>) =>
  jsonLd.itemListElement.map(({ name, item }) => ({ name, item }));

describe("buildBreadcrumbJsonLd", () => {
  test("builds a BreadcrumbList from a trail", () => {
    const trail = buildBreadcrumbTrail("/users/1", definitions);
    expect(
      buildBreadcrumbJsonLd(trail, { origin: "https://example.com" }),
    ).toStrictEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://example.com/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Users",
          item: "https://example.com/users",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "User",
          item: "https://example.com/users/1",
        },
      ],
    });
  });

  test("gives an empty list for an empty trail", () => {
    expect(
      buildBreadcrumbJsonLd([], { origin: "https://example.com" })
        .itemListElement,
    ).toStrictEqual([]);
  });

  test.each([
    {
      origin: "https://example.com",
      basePath: "/app",
      expected: "https://example.com/app/users",
    },
    {
      origin: "https://example.com/",
      basePath: "/app/",
      expected: "https://example.com/app/users",
    },
    {
      origin: "https://example.com",
      basePath: "/",
      expected: "https://example.com/users",
    },
    {
      origin: "https://example.com",
      basePath: "",
      expected: "https://example.com/users",
    },
  ])(
    "joins $origin and base path $basePath to $expected",
    ({ origin, basePath, expected }) => {
      const [item] = buildBreadcrumbJsonLd(
        [{ path: "/users", label: "Users" }],
        {
          origin,
          basePath,
        },
      ).itemListElement;
      expect(item?.item).toBe(expected);
    },
  );

  test.each([
    { basePath: "/app", expected: "https://example.com/app" },
    { basePath: "", expected: "https://example.com/" },
  ])(
    "gives the root path with base path $basePath the URL $expected",
    ({ basePath, expected }) => {
      const [item] = buildBreadcrumbJsonLd([{ path: "/", label: "Home" }], {
        origin: "https://example.com",
        basePath,
      }).itemListElement;
      expect(item?.item).toBe(expected);
    },
  );

  test("fills in the params of each breadcrumb", () => {
    const trail: Breadcrumb[] = [
      { path: "/users/{userId}", label: "User", params: { userId: "1" } },
      {
        path: "/users/{userId}/posts/{postId}",
        label: "Post",
        params: { userId: "1", postId: "2" },
      },
    ];
    expect(
      items(buildBreadcrumbJsonLd(trail, { origin: "https://example.com" })),
    ).toStrictEqual([
      { name: "User", item: "https://example.com/users/1" },
      { name: "Post", item: "https://example.com/users/1/posts/2" },
    ]);
  });

  test.each([
    { name: "a string", label: () => "User 1", expected: "User 1" },
    { name: "a number", label: () => 1, expected: "1" },
  ])("uses a function label that returns $name", ({ label, expected }) => {
    const [item] = buildBreadcrumbJsonLd([{ path: "/users/1", label }], {
      origin: "https://example.com",
    }).itemListElement;
    expect(item?.name).toBe(expected);
  });

  test("calls a function label with the breadcrumb's params", () => {
    const [item] = buildBreadcrumbJsonLd(
      [
        {
          path: "/users/{id}",
          label: ({ id }) => `User ${id ?? ""}`,
          params: { id: "1" },
        },
      ],
      { origin: "https://example.com" },
    ).itemListElement;
    expect(item?.name).toBe("User 1");
  });

  test("leaves out a breadcrumb whose label has no string, and keeps positions in order", () => {
    const warn = mockWarn();
    const trail: Breadcrumb[] = [
      { path: "/", label: "Home" },
      { path: "/users", label: () => null },
      { path: "/users/1", label: "User" },
    ];
    const { itemListElement } = buildBreadcrumbJsonLd(trail, {
      origin: "https://example.com",
    });
    expect(
      itemListElement.map(({ position, name }) => ({ position, name })),
    ).toStrictEqual([
      { position: 1, name: "Home" },
      { position: 2, name: "User" },
    ]);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain('"/users"');
  });

  test("doesn't warn in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = mockWarn();
    buildBreadcrumbJsonLd([{ path: "/users", label: () => null }], {
      origin: "https://example.com",
    });
    expect(warn).not.toHaveBeenCalled();
  });

  test.each([
    { name: "an empty label", label: "" },
    { name: "a blank label", label: "  " },
    { name: "a function label that returns an empty string", label: () => "" },
  ])("leaves out a breadcrumb with $name", ({ label }) => {
    const warn = mockWarn();
    const { itemListElement } = buildBreadcrumbJsonLd(
      [
        { path: "/", label: "Home" },
        { path: "/users/1", label },
      ],
      { origin: "https://example.com" },
    );
    expect(itemListElement.map(({ item }) => item)).toStrictEqual([
      "https://example.com/",
    ]);
    expect(warn).toHaveBeenCalledOnce();
  });

  test.each([
    { tag: "red apples", expected: "https://example.com/tags/red%20apples" },
    { tag: "red%20apples", expected: "https://example.com/tags/red%20apples" },
    { tag: "æble", expected: "https://example.com/tags/%C3%A6ble" },
  ])("encodes the param $tag in the URL as $expected", ({ tag, expected }) => {
    const [item] = buildBreadcrumbJsonLd(
      [{ path: "/tags/{tag}", label: "Tag", params: { tag } }],
      { origin: "https://example.com" },
    ).itemListElement;
    expect(item?.item).toBe(expected);
  });

  test("takes the URLs of wildcard breadcrumbs from the current path", () => {
    const currentPath = "/posts/2/a/comments";
    const trail = buildBreadcrumbTrail(currentPath, wildcards);
    expect(
      buildBreadcrumbJsonLd(trail, {
        origin: "https://example.com",
        currentPath,
      }).itemListElement.map(({ item }) => item),
    ).toStrictEqual([
      "https://example.com/posts/2",
      "https://example.com/posts/2/a",
      "https://example.com/posts/2/a/comments",
    ]);
  });

  test("takes the URL of a current page with ** from the current path", () => {
    const docs: Breadcrumb[] = [
      { path: "/docs", label: "Docs" },
      { path: "/docs/**", label: "Page", parent: "/docs" },
    ];
    const currentPath = "/docs/a/b";
    expect(
      buildBreadcrumbJsonLd(buildBreadcrumbTrail(currentPath, docs), {
        origin: "https://example.com",
        currentPath,
      }).itemListElement.map(({ item }) => item),
    ).toStrictEqual([
      "https://example.com/docs",
      "https://example.com/docs/a/b",
    ]);
  });

  test("leaves out a parent with ** in its path", () => {
    const warn = mockWarn();
    const docs: Breadcrumb[] = [
      { path: "/docs/**", label: "Docs" },
      { path: "/docs/**/edit", label: "Edit", parent: "/docs/**" },
    ];
    const currentPath = "/docs/a/b/edit";
    expect(
      buildBreadcrumbJsonLd(buildBreadcrumbTrail(currentPath, docs), {
        origin: "https://example.com",
        currentPath,
      }).itemListElement.map(({ item }) => item),
    ).toStrictEqual(["https://example.com/docs/a/b/edit"]);
    expect(warn.mock.calls[0]?.[0]).toContain('"/docs/**"');
  });

  test("leaves out a breadcrumb with a wildcard without the current path", () => {
    const warn = mockWarn();
    const trail = buildBreadcrumbTrail("/posts/2/a/comments", wildcards);
    expect(
      buildBreadcrumbJsonLd(trail, {
        origin: "https://example.com",
      }).itemListElement.map(({ item }) => item),
    ).toStrictEqual(["https://example.com/posts/2"]);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  test("leaves out a parent whose param the current path doesn't fill", () => {
    const warn = mockWarn();
    const list: Breadcrumb[] = [
      { path: "/orgs/{orgId}", label: "Org" },
      { path: "/projects/{projectId}", label: "Project", parent: "/orgs/acme" },
    ];
    const currentPath = "/projects/5";
    expect(
      buildBreadcrumbJsonLd(buildBreadcrumbTrail(currentPath, list), {
        origin: "https://example.com",
        currentPath,
      }).itemListElement.map(({ item }) => item),
    ).toStrictEqual(["https://example.com/projects/5"]);
    expect(warn.mock.calls[0]?.[0]).toContain('"/orgs/{orgId}"');
  });

  test("keeps a breadcrumb whose param value has a *", () => {
    const trail: Breadcrumb[] = [
      { path: "/search/{query}", label: "Search", params: { query: "a*" } },
      {
        path: "/search/{query}/results",
        label: "Results",
        params: { query: "a*" },
      },
    ];
    expect(
      buildBreadcrumbJsonLd(trail, {
        origin: "https://example.com",
      }).itemListElement.map(({ item }) => item),
    ).toStrictEqual([
      "https://example.com/search/a*",
      "https://example.com/search/a*/results",
    ]);
  });

  test.each([
    { tag: "c#", expected: "https://example.com/tags/c%23" },
    { tag: "what?", expected: "https://example.com/tags/what%3F" },
    { tag: "100%", expected: "https://example.com/tags/100%25" },
  ])("encodes the param $tag as $expected", ({ tag, expected }) => {
    const [item] = buildBreadcrumbJsonLd(
      [{ path: "/tags/{tag}", label: "Tag", params: { tag } }],
      { origin: "https://example.com" },
    ).itemListElement;
    expect(item?.item).toBe(expected);
  });

  test("takes the URL of the current page from the current path", () => {
    const currentPath = "/users/1/posts/2";
    const trail = buildBreadcrumbTrail(currentPath, definitions);
    expect(
      buildBreadcrumbJsonLd(trail, {
        origin: "https://example.com",
        currentPath,
      }).itemListElement.at(-1)?.item,
    ).toBe("https://example.com/users/1/posts/2");
  });

  test.each([
    { origin: "example.com" },
    { origin: "localhost:3000" },
    { origin: "example.com:8080" },
  ])("warns about the origin $origin without a scheme", ({ origin }) => {
    const warn = mockWarn();
    buildBreadcrumbJsonLd([{ path: "/users", label: "Users" }], { origin });
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain(`"${origin}"`);
  });

  test.each([
    { origin: "https://example.com" },
    { origin: "http://localhost:3000" },
  ])("doesn't warn about the origin $origin", ({ origin }) => {
    const warn = mockWarn();
    buildBreadcrumbJsonLd([{ path: "/users", label: "Users" }], { origin });
    expect(warn).not.toHaveBeenCalled();
  });

  test("adds a leading slash to a base path without one", () => {
    const [item] = buildBreadcrumbJsonLd([{ path: "/users", label: "Users" }], {
      origin: "https://example.com",
      basePath: "app",
    }).itemListElement;
    expect(item?.item).toBe("https://example.com/app/users");
  });

  test("uses getName in place of the label", () => {
    const trail: Breadcrumb<{ key: string }>[] = [
      { path: "/", label: () => null, meta: { key: "home" } },
      { path: "/users", label: "Users", meta: { key: "users" } },
    ];
    expect(
      items(
        buildBreadcrumbJsonLd(trail, {
          origin: "https://example.com",
          getName: (breadcrumb) => breadcrumb.meta?.key,
        }),
      ),
    ).toStrictEqual([
      { name: "home", item: "https://example.com/" },
      { name: "users", item: "https://example.com/users" },
    ]);
  });

  test("leaves out a breadcrumb for which getName returns undefined", () => {
    mockWarn();
    const { itemListElement } = buildBreadcrumbJsonLd(
      [
        { path: "/", label: "Home" },
        { path: "/users", label: "Users" },
      ],
      {
        origin: "https://example.com",
        getName: (breadcrumb) =>
          breadcrumb.path === "/" ? undefined : "Users",
      },
    );
    expect(itemListElement.map(({ item }) => item)).toStrictEqual([
      "https://example.com/users",
    ]);
  });
});
