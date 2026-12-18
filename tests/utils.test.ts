import { describe, expect, test } from "vitest";
import {
  buildBreadcrumbTrail,
  matchBreadcrumbByPath,
  replacePathParams,
  stripBasePath,
} from "../src/utils";
import type { Breadcrumb } from "../src/types";
import { definitions, paths } from "./fixtures";

describe("matchBreadcrumbByPath", () => {
  test.each([
    { path: "/", expected: "/" },
    { path: "/users", expected: "/users" },
    { path: "/users/1", expected: "/users/{id}" },
    { path: "/users/1/posts", expected: "/users/{id}/posts" },
    { path: "/users/1/posts/2", expected: "/users/{id}/posts/{id}" },
    { path: "/users/1/posts/2/a", expected: "/users/{id}/posts/{id}/*" },
    {
      path: "/users/1/posts/2/a/comments",
      expected: "/users/{id}/posts/{id}/*/comments",
    },
    {
      path: "/users/1/posts/2/a/likes/b",
      expected: "/users/{id}/posts/{id}/*/likes/*",
    },
  ])("matches $path to $expected", ({ path, expected }) => {
    expect(matchBreadcrumbByPath(path, definitions)?.path).toBe(expected);
  });

  test.each([
    { path: "/does-not-exist" },
    { path: "/users/1/unknown" },
    { path: "" },
  ])("returns undefined for $path", ({ path }) => {
    expect(matchBreadcrumbByPath(path, definitions)).toBeUndefined();
  });

  test("returns the definition object itself", () => {
    expect(matchBreadcrumbByPath("/about", definitions)).toBe(
      definitions.at(-1),
    );
  });
  test.each([
    {
      name: "static segment beats {param}",
      definitions: ["/users/{id}", "/users/new"],
      path: "/users/new",
      expected: "/users/new",
    },
    {
      name: "{param} still matches other values",
      definitions: ["/users/{id}", "/users/new"],
      path: "/users/1",
      expected: "/users/{id}",
    },
    {
      name: "{param} beats *",
      definitions: ["/docs/*", "/docs/{slug}"],
      path: "/docs/intro",
      expected: "/docs/{slug}",
    },
    {
      name: "segments are compared from left to right",
      definitions: ["/{team}/settings", "/admin/{page}"],
      path: "/admin/settings",
      expected: "/admin/{page}",
    },
  ])("$name, whatever the order", ({ definitions, path, expected }) => {
    const list = definitions.map((p) => ({ path: p, label: p }));
    expect(matchBreadcrumbByPath(path, list)?.path).toBe(expected);
    expect(matchBreadcrumbByPath(path, list.toReversed())?.path).toBe(expected);
  });

  test("on a tie, the first definition wins", () => {
    const list: Breadcrumb[] = [
      { path: "/users/{id}", label: "First" },
      { path: "/users/{userId}", label: "Second" },
    ];
    expect(matchBreadcrumbByPath("/users/1", list)?.label).toBe("First");
  });

  test.each([
    { definition: "/file.json", path: "/file.json", matches: true },
    { definition: "/file.json", path: "/filexjson", matches: false },
    { definition: "/c++", path: "/c++", matches: true },
    { definition: "/c++", path: "/cc", matches: false },
    { definition: "/what?", path: "/what?", matches: true },
    { definition: "/what?", path: "/wha", matches: false },
    { definition: "/(group)", path: "/(group)", matches: true },
    { definition: "/(group)", path: "/group", matches: false },
    { definition: "/a|b", path: "/a|b", matches: true },
    { definition: "/a|b", path: "/b", matches: false },
    { definition: "/price$", path: "/price$", matches: true },
    { definition: "/files/{name}.json", path: "/files/a.json", matches: true },
    { definition: "/files/{name}.json", path: "/files/axjson", matches: false },
  ])(
    "treats special characters literally: $definition matches $path is $matches",
    ({ definition, path, matches }) => {
      const list: Breadcrumb[] = [{ path: definition, label: "X" }];
      expect(matchBreadcrumbByPath(path, list) !== undefined).toBe(matches);
    },
  );
  test.each([
    { definition: "/users", path: "/users/" },
    { definition: "/users/", path: "/users" },
    { definition: "/users/{id}", path: "/users/1/" },
    { definition: "/users/{id}", path: "/users/1//" },
    { definition: "/docs/**", path: "/docs/a/b/" },
  ])(
    "ignores a trailing slash: $definition matches $path",
    ({ definition, path }) => {
      const list: Breadcrumb[] = [{ path: definition, label: "X" }];
      expect(matchBreadcrumbByPath(path, list)?.path).toBe(definition);
    },
  );

  test.each([
    { path: "/docs/a", matches: true },
    { path: "/docs/a/b", matches: true },
    { path: "/docs/a/b/c", matches: true },
    { path: "/docs", matches: false },
    { path: "/docsa/b", matches: false },
  ])(
    "matches one or more segments with **: /docs/** matches $path is $matches",
    ({ path, matches }) => {
      const list: Breadcrumb[] = [{ path: "/docs/**", label: "Docs" }];
      expect(matchBreadcrumbByPath(path, list) !== undefined).toBe(matches);
    },
  );

  test.each([
    { path: "/docs/a/edit", matches: true },
    { path: "/docs/a/b/edit", matches: true },
    { path: "/docs/edit", matches: false },
    { path: "/docs/a/b", matches: false },
  ])(
    "matches ** in the middle of a path: /docs/**/edit matches $path is $matches",
    ({ path, matches }) => {
      const list: Breadcrumb[] = [{ path: "/docs/**/edit", label: "Edit" }];
      expect(matchBreadcrumbByPath(path, list) !== undefined).toBe(matches);
    },
  );

  test.each([
    {
      name: "* beats **",
      definitions: ["/docs/**", "/docs/*"],
      path: "/docs/a",
      expected: "/docs/*",
    },
    {
      name: "** still matches more segments",
      definitions: ["/docs/**", "/docs/*"],
      path: "/docs/a/b",
      expected: "/docs/**",
    },
    {
      name: "a static segment after * beats **",
      definitions: ["/docs/**", "/docs/*/edit"],
      path: "/docs/a/edit",
      expected: "/docs/*/edit",
    },
  ])("$name, whatever the order", ({ definitions, path, expected }) => {
    const list = definitions.map((p) => ({ path: p, label: p }));
    expect(matchBreadcrumbByPath(path, list)?.path).toBe(expected);
    expect(matchBreadcrumbByPath(path, list.toReversed())?.path).toBe(expected);
  });

  test("matches a hidden breadcrumb", () => {
    const list: Breadcrumb[] = [{ path: "/a", label: "A", hidden: true }];
    expect(matchBreadcrumbByPath("/a", list)?.path).toBe("/a");
  });
});

describe("stripBasePath", () => {
  test.each([
    { path: "/app/users", basePath: "/app", expected: "/users" },
    { path: "/app/users", basePath: "/app/", expected: "/users" },
    { path: "/app", basePath: "/app", expected: "/" },
    { path: "/app/", basePath: "/app", expected: "/" },
    { path: "/a/b/users", basePath: "/a/b", expected: "/users" },
    { path: "/users", basePath: "", expected: "/users" },
    { path: "/users", basePath: "/", expected: "/users" },
  ])(
    "strips $basePath from $path as $expected",
    ({ path, basePath, expected }) => {
      expect(stripBasePath(path, basePath)).toBe(expected);
    },
  );

  test.each([
    { path: "/users", basePath: "/app" },
    { path: "/application/users", basePath: "/app" },
    { path: "/", basePath: "/app" },
  ])("returns undefined for $path outside $basePath", ({ path, basePath }) => {
    expect(stripBasePath(path, basePath)).toBeUndefined();
  });
});

describe("buildBreadcrumbTrail", () => {
  test.each([
    { path: "/does-not-exist", expected: [] },
    { path: "/", expected: ["/"] },
    { path: "/about", expected: ["/about"] },
    { path: "/users", expected: ["/", "/users"] },
    { path: "/users/1", expected: ["/", "/users", "/users/{id}"] },
    {
      path: "/users/1/posts/2",
      expected: [
        "/",
        "/users",
        "/users/{id}",
        "/users/{id}/posts",
        "/users/{id}/posts/{id}",
      ],
    },
    {
      path: "/users/1/posts/2/a/comments",
      expected: [
        "/",
        "/users",
        "/users/{id}",
        "/users/{id}/posts",
        "/users/{id}/posts/{id}",
        "/users/{id}/posts/{id}/*",
        "/users/{id}/posts/{id}/*/comments",
      ],
    },
  ])("builds the trail for $path", ({ path, expected }) => {
    expect(paths(buildBreadcrumbTrail(path, definitions))).toStrictEqual(
      expected,
    );
  });

  test.each([
    {
      name: "two parents form a loop",
      definitions: [
        { path: "/a", label: "A", parent: "/b" },
        { path: "/b", label: "B", parent: "/a" },
      ],
      expected: ["/b", "/a"],
    },
    {
      name: "a breadcrumb is its own parent",
      definitions: [{ path: "/a", label: "A", parent: "/a" }],
      expected: ["/a"],
    },
    {
      name: "a parent has no definition",
      definitions: [{ path: "/a", label: "A", parent: "/missing" }],
      expected: ["/a"],
    },
  ])("stops when $name", ({ definitions, expected }) => {
    expect(paths(buildBreadcrumbTrail("/a", definitions))).toStrictEqual(
      expected,
    );
  });

  test("finds a parent by exact path before matching", () => {
    const list: Breadcrumb[] = [
      { path: "/users/{id}", label: "User", parent: "/users" },
      { path: "/users/new", label: "New user", parent: "/users" },
      { path: "/users", label: "Users" },
      { path: "/users/{id}/edit", label: "Edit", parent: "/users/{id}" },
    ];
    expect(paths(buildBreadcrumbTrail("/users/1/edit", list))).toStrictEqual([
      "/users",
      "/users/{id}",
      "/users/{id}/edit",
    ]);
    expect(paths(buildBreadcrumbTrail("/users/new", list))).toStrictEqual([
      "/users",
      "/users/new",
    ]);
  });

  test("does not change the trail array passed in", () => {
    const tail: Breadcrumb[] = [{ path: "/tail", label: "Tail" }];
    const trail = buildBreadcrumbTrail("/users", definitions, tail);
    expect(paths(tail)).toStrictEqual(["/tail"]);
    expect(paths(trail)).toStrictEqual(["/", "/users", "/tail"]);
  });

  test("fills params from the path", () => {
    const list: Breadcrumb[] = [
      { path: "/users", label: "Users" },
      { path: "/users/{userId}", label: "User", parent: "/users" },
      {
        path: "/users/{userId}/posts",
        label: "Posts",
        parent: "/users/{userId}",
      },
      {
        path: "/users/{userId}/posts/{postId}",
        label: "Post",
        parent: "/users/{userId}/posts",
      },
    ];
    const trail = buildBreadcrumbTrail("/users/1/posts/2", list);
    expect(trail.map((b) => b.params)).toStrictEqual([
      undefined,
      { userId: "1" },
      { userId: "1" },
      { userId: "1", postId: "2" },
    ]);
  });

  test("keeps params set on the definition over values from the path", () => {
    const list: Breadcrumb[] = [
      { path: "/teams/{teamId}", label: "Team", params: { teamId: "7" } },
      {
        path: "/teams/{teamId}/members/{memberId}",
        label: "Member",
        parent: "/teams/{teamId}",
      },
    ];
    const trail = buildBreadcrumbTrail("/teams/1/members/2", list);
    expect(trail.map((b) => b.params)).toStrictEqual([
      { teamId: "7" },
      { teamId: "1", memberId: "2" },
    ]);
  });

  test("leaves values from the path encoded", () => {
    const list: Breadcrumb[] = [{ path: "/tags/{tag}", label: "Tag" }];
    const [tag] = buildBreadcrumbTrail("/tags/a%20b", list);
    expect(tag?.params).toStrictEqual({ tag: "a%20b" });
  });

  test("uses the first value for a name used twice", () => {
    const [user] = buildBreadcrumbTrail("/users/1/posts/2", definitions).slice(
      2,
    );
    expect(user?.params).toStrictEqual({ id: "1" });
  });

  test("keeps a function label, to call with the filled params", () => {
    const label = ({ id }: Record<string, string>) => `User ${id}`;
    const list: Breadcrumb[] = [
      { path: "/users", label: "Users" },
      { path: "/users/{id}", label, parent: "/users" },
    ];
    const user = buildBreadcrumbTrail("/users/1", list).at(-1);
    expect(user?.label).toBe(label);
    expect(label(user?.params ?? {})).toBe("User 1");
  });

  test("builds the trail for a path with a trailing slash", () => {
    expect(paths(buildBreadcrumbTrail("/users/1/", definitions))).toStrictEqual(
      ["/", "/users", "/users/{id}"],
    );
  });

  test("fills params around a **", () => {
    const list: Breadcrumb[] = [
      { path: "/repos/{repo}", label: "Repo" },
      {
        path: "/repos/{repo}/**/{file}.md",
        label: "File",
        parent: "/repos/{repo}",
      },
    ];
    const trail = buildBreadcrumbTrail("/repos/abc/docs/guides/intro.md", list);
    expect(trail.map((b) => b.params)).toStrictEqual([
      { repo: "abc" },
      { repo: "abc", file: "intro" },
    ]);
  });

  test.each([
    { path: "/users/1/posts", expected: ["/", "/users/{id}/posts"] },
    { path: "/users/1", expected: ["/", "/users/{id}"] },
    { path: "/users", expected: ["/", "/users"] },
  ])(
    "leaves hidden parents out of the trail for $path",
    ({ path, expected }) => {
      const list: Breadcrumb[] = [
        { path: "/", label: "Home" },
        { path: "/users", label: "Users", parent: "/", hidden: true },
        {
          path: "/users/{id}",
          label: "User",
          parent: "/users",
          hidden: true,
        },
        { path: "/users/{id}/posts", label: "Posts", parent: "/users/{id}" },
      ];
      expect(paths(buildBreadcrumbTrail(path, list))).toStrictEqual(expected);
      expect(
        paths(buildBreadcrumbTrail(path, list.toReversed())),
      ).toStrictEqual(expected);
    },
  );

  test("keeps the matched breadcrumb when it is hidden", () => {
    const list: Breadcrumb[] = [
      { path: "/", label: "Home" },
      { path: "/users/{id}", label: "User", parent: "/", hidden: true },
    ];
    const trail = buildBreadcrumbTrail("/users/1", list);
    expect(paths(trail)).toStrictEqual(["/", "/users/{id}"]);
    expect(trail.at(-1)?.params).toStrictEqual({ id: "1" });
  });

  test("fills params past a hidden breadcrumb", () => {
    const list: Breadcrumb[] = [
      { path: "/users/{id}", label: "User", hidden: true },
      { path: "/users/{id}/posts", label: "Posts", parent: "/users/{id}" },
    ];
    const [posts] = buildBreadcrumbTrail("/users/1/posts", list);
    expect(posts?.path).toBe("/users/{id}/posts");
    expect(posts?.params).toStrictEqual({ id: "1" });
  });

  test("keeps meta on the breadcrumbs in the trail", () => {
    const meta = { icon: "user" };
    const list: Breadcrumb<{ icon: string }>[] = [
      { path: "/users", label: "Users" },
      { path: "/users/{id}", label: "User", parent: "/users", meta },
    ];
    const user = buildBreadcrumbTrail("/users/1", list).at(-1);
    expect(user?.meta).toBe(meta);
  });

  test("does not change the definitions", () => {
    const list: Breadcrumb[] = [{ path: "/users/{id}", label: "User" }];
    const [user] = buildBreadcrumbTrail("/users/1", list);
    expect(user?.params).toStrictEqual({ id: "1" });
    expect(list[0]?.params).toBeUndefined();
  });
});

describe("replacePathParams", () => {
  test.each([
    { path: "/users", params: undefined, expected: "/users" },
    { path: "/users", params: {}, expected: "/users" },
    { path: "/users/{id}", params: { other: "1" }, expected: "/users/{id}" },
    { path: "/users/{id}", params: { id: "1" }, expected: "/users/1" },
    {
      path: "/users/{id}/posts",
      params: { id: "1" },
      expected: "/users/1/posts",
    },
    {
      path: "/users/{userId}/posts/{postId}",
      params: { userId: "1", postId: "2" },
      expected: "/users/1/posts/2",
    },
    {
      path: "/users/{id}/posts/{id}",
      params: { id: "1" },
      expected: "/users/1/posts/1",
    },
    { path: "/files/{name}", params: { name: "$&" }, expected: "/files/$&" },
    {
      path: "/users/{constructor}",
      params: {},
      expected: "/users/{constructor}",
    },
  ])(
    "replaces $path with $params as $expected",
    ({ path, params, expected }) => {
      expect(replacePathParams(path, params)).toBe(expected);
    },
  );
});
