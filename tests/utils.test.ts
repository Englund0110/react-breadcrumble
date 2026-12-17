import { describe, expect, test } from "vitest";
import {
  buildBreadcrumbTrail,
  matchBreadcrumbByPath,
  replacePathParams,
} from "../src/utils";
import type { Breadcrumb } from "../src/types";

const definitions: Breadcrumb[] = [
  { path: "/", label: "Home" },
  { path: "/users", label: "Users", parent: "/" },
  { path: "/users/{id}", label: "User", parent: "/users" },
  { path: "/users/{id}/posts", label: "Posts", parent: "/users/{id}" },
  {
    path: "/users/{id}/posts/{id}",
    label: "Post",
    parent: "/users/{id}/posts",
  },
  {
    path: "/users/{id}/posts/{id}/*",
    label: "Post section",
    parent: "/users/{id}/posts/{id}",
  },
  {
    path: "/users/{id}/posts/{id}/*/comments",
    label: "Comments",
    parent: "/users/{id}/posts/{id}/*",
  },
  {
    path: "/users/{id}/posts/{id}/*/likes/*",
    label: "Likes",
    parent: "/users/{id}/posts/{id}/*",
  },
  { path: "/about", label: "About" },
];

const paths = (trail: Breadcrumb[]) => trail.map((b) => b.path);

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
});

describe("replacePathParams", () => {
  test.each([
    { path: "/users", params: undefined, expected: "/users" },
    { path: "/users", params: [], expected: "/users" },
    {
      path: "/users/{id}",
      params: [{ key: "other", value: "1" }],
      expected: "/users/{id}",
    },
    {
      path: "/users/{id}",
      params: [{ key: "id", value: "1" }],
      expected: "/users/1",
    },
    {
      path: "/users/{id}/posts",
      params: [{ key: "id", value: "1" }],
      expected: "/users/1/posts",
    },
    {
      path: "/users/{id}/posts/{id}",
      params: [
        { key: "id", value: "1" },
        { key: "id", value: "2" },
      ],
      expected: "/users/1/posts/2",
    },
  ])(
    "replaces $path with $params as $expected",
    ({ path, params, expected }) => {
      expect(replacePathParams(path, params)).toBe(expected);
    },
  );
});
