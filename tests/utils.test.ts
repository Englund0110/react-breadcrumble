import { expect, test, describe } from "vitest";
import {
  buildBreadcrumbTrail,
  matchBreadcrumbByPath,
  replacePathParams,
} from "../src/utils";
import type { Breadcrumb } from "../src/types";

// Shared breadcrumbs data
const breadcrumbs: Breadcrumb[] = [
  { path: "/", label: "Home" },
  { path: "/users", label: "Users" },
  { path: "/users/{id}", label: "User" },
  { path: "/users/{id}/posts", label: "Posts" },
  { path: "/users/{id}/posts/{id}", label: "Post" },
  { path: "/users/{id}/posts/{id}/*", label: "Post" },
  { path: "/users/{id}/posts/{id}/*/comments", label: "Comments" },
  { path: "/users/{id}/posts/{id}/*/likes/*", label: "Likes" },
  { path: "/about", label: "About" },
];

const breadcrumbsWithParents: Breadcrumb[] = [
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
    label: "Post",
    parent: "/users/{id}/posts/{id}",
  },
  {
    path: "/users/{id}/posts/{id}/*/comments",
    label: "Comments",
    parent: "/users/{id}/posts/{id}/*",
  },
  { path: "/about", label: "About" },
];

// Tests
describe("matchBreadcrumbByPath", () => {
  test.each([
    ["/", { path: "/", label: "Home" }],
    ["/users", { path: "/users", label: "Users" }],
    ["/users/123", { path: "/users/{id}", label: "User" }],
    ["/users/123/posts", { path: "/users/{id}/posts", label: "Posts" }],
    [
      "/users/123/posts/{id}",
      { path: "/users/{id}/posts/{id}", label: "Post" },
    ],
    [
      "/users/123/posts/{id}/wildcard",
      { path: "/users/{id}/posts/{id}/*", label: "Post" },
    ],
    [
      "/users/123/posts/{id}/wildcard/comments",
      { path: "/users/{id}/posts/{id}/*/comments", label: "Comments" },
    ],
    [
      "/users/123/posts/{id}/wildcard/likes/anotherwildcard",
      { path: "/users/{id}/posts/{id}/*/likes/*", label: "Likes" },
    ],
  ])("finds breadcrumb for path %s", (path, expected) => {
    expect(matchBreadcrumbByPath(path, breadcrumbs)).toStrictEqual(expected);
  });
});

describe("buildBreadcrumbTrail", () => {
  test.each([
    ["/does-not-exist", []],
    ["/", [{ path: "/", label: "Home" }]],
    [
      "/users",
      [
        { path: "/", label: "Home" },
        { path: "/users", label: "Users", parent: "/" },
      ],
    ],
    [
      "/users/123",
      [
        { path: "/", label: "Home" },
        { path: "/users", label: "Users", parent: "/" },
        { path: "/users/{id}", label: "User", parent: "/users" },
      ],
    ],
    [
      "/users/123/posts",
      [
        { path: "/", label: "Home" },
        { path: "/users", label: "Users", parent: "/" },
        { path: "/users/{id}", label: "User", parent: "/users" },
        { path: "/users/{id}/posts", label: "Posts", parent: "/users/{id}" },
      ],
    ],
    [
      "/users/123/posts/321",
      [
        { path: "/", label: "Home" },
        { path: "/users", label: "Users", parent: "/" },
        { path: "/users/{id}", label: "User", parent: "/users" },
        { path: "/users/{id}/posts", label: "Posts", parent: "/users/{id}" },
        {
          path: "/users/{id}/posts/{id}",
          label: "Post",
          parent: "/users/{id}/posts",
        },
      ],
    ],
    [
      "/users/123/posts/321/wildcard",
      [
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
          label: "Post",
          parent: "/users/{id}/posts/{id}",
        },
      ],
    ],
    [
      "/users/123/posts/321/wildcard/comments",
      [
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
          label: "Post",
          parent: "/users/{id}/posts/{id}",
        },
        {
          path: "/users/{id}/posts/{id}/*/comments",
          label: "Comments",
          parent: "/users/{id}/posts/{id}/*",
        },
      ],
    ],
  ])("returns breadcrumb trail for path %s", (path, expected) => {
    expect(buildBreadcrumbTrail(path, breadcrumbsWithParents)).toStrictEqual(
      expected,
    );
  });
});

describe("replacePathParams", () => {
  test.each([
    [{ path: "/users", label: "Users", parent: "/" }, [], "/users"],
    [
      {
        path: "/users/{id}",
        label: "User",
        parent: "/users",
        params: [{ key: "ids", value: "123" }],
      },
      [{ key: "ids", value: "123" }],
      "/users/{id}",
    ],
    [
      {
        path: "/users/{id}",
        label: "User",
        parent: "/users",
        params: [{ key: "id", value: "123" }],
      },
      [{ key: "id", value: "123" }],
      "/users/123",
    ],
    [
      {
        path: "/users/{id}/posts",
        label: "Posts",
        parent: "/users",
        params: [{ key: "id", value: "123" }],
      },
      [{ key: "id", value: "123" }],
      "/users/123/posts",
    ],
    [
      {
        path: "/users/{id}/posts/{id}",
        label: "Posts",
        parent: "/users",
        params: [
          { key: "id", value: "123" },
          { key: "id", value: "312" },
        ],
      },
      [
        { key: "id", value: "123" },
        { key: "id", value: "312" },
      ],
      "/users/123/posts/312",
    ],
  ])(
    "replaces placeholders in path %s with params %s",
    (breadcrumb, params, expected) => {
      expect(replacePathParams(breadcrumb.path, params)).toStrictEqual(
        expected,
      );
    },
  );
});

describe("matchBreadcrumbByPath picks the most specific definition", () => {
  test("static segment beats {param}, whatever the order", () => {
    const definitions: Breadcrumb[] = [
      { path: "/users/{id}", label: "User" },
      { path: "/users/new", label: "New user" },
    ];
    expect(matchBreadcrumbByPath("/users/new", definitions)?.label).toBe(
      "New user",
    );
    expect(
      matchBreadcrumbByPath("/users/new", [...definitions].reverse())?.label,
    ).toBe("New user");
    expect(matchBreadcrumbByPath("/users/123", definitions)?.label).toBe(
      "User",
    );
  });

  test("{param} beats *, whatever the order", () => {
    const definitions: Breadcrumb[] = [
      { path: "/docs/*", label: "Any" },
      { path: "/docs/{slug}", label: "Doc" },
    ];
    expect(matchBreadcrumbByPath("/docs/intro", definitions)?.label).toBe(
      "Doc",
    );
    expect(
      matchBreadcrumbByPath("/docs/intro", [...definitions].reverse())?.label,
    ).toBe("Doc");
  });

  test("segments are compared from left to right", () => {
    const definitions: Breadcrumb[] = [
      { path: "/{team}/settings", label: "Team settings" },
      { path: "/admin/{page}", label: "Admin page" },
    ];
    expect(matchBreadcrumbByPath("/admin/settings", definitions)?.label).toBe(
      "Admin page",
    );
  });

  test("on a tie, the first definition wins", () => {
    const definitions: Breadcrumb[] = [
      { path: "/users/{id}", label: "First" },
      { path: "/users/{userId}", label: "Second" },
    ];
    expect(matchBreadcrumbByPath("/users/1", definitions)?.label).toBe("First");
  });
});

describe("matchBreadcrumbByPath treats special characters literally", () => {
  test.each([
    ["/file.json", "/file.json", true],
    ["/file.json", "/filexjson", false],
    ["/c++", "/c++", true],
    ["/c++", "/cc", false],
    ["/what?", "/what?", true],
    ["/what?", "/wha", false],
    ["/(group)", "/(group)", true],
    ["/(group)", "/group", false],
    ["/a|b", "/a|b", true],
    ["/a|b", "/b", false],
    ["/price$", "/price$", true],
    ["/files/{name}.json", "/files/report.json", true],
    ["/files/{name}.json", "/files/reportxjson", false],
  ])("definition %s matches %s: %s", (definitionPath, path, matches) => {
    const definitions: Breadcrumb[] = [{ path: definitionPath, label: "X" }];
    expect(matchBreadcrumbByPath(path, definitions) !== undefined).toBe(
      matches,
    );
  });
});

describe("buildBreadcrumbTrail", () => {
  test("stops when two parents form a loop", () => {
    const definitions: Breadcrumb[] = [
      { path: "/a", label: "A", parent: "/b" },
      { path: "/b", label: "B", parent: "/a" },
    ];
    expect(
      buildBreadcrumbTrail("/a", definitions).map((b) => b.label),
    ).toStrictEqual(["B", "A"]);
  });

  test("stops when a breadcrumb is its own parent", () => {
    const definitions: Breadcrumb[] = [
      { path: "/a", label: "A", parent: "/a" },
    ];
    expect(
      buildBreadcrumbTrail("/a", definitions).map((b) => b.label),
    ).toStrictEqual(["A"]);
  });

  test("stops at a parent that has no definition", () => {
    const definitions: Breadcrumb[] = [
      { path: "/a", label: "A", parent: "/missing" },
    ];
    expect(
      buildBreadcrumbTrail("/a", definitions).map((b) => b.label),
    ).toStrictEqual(["A"]);
  });

  test("finds the parent by exact path before matching", () => {
    const definitions: Breadcrumb[] = [
      { path: "/users/{id}", label: "User", parent: "/users" },
      { path: "/users/new", label: "New user", parent: "/users" },
      { path: "/users", label: "Users" },
      { path: "/users/{id}/edit", label: "Edit", parent: "/users/{id}" },
    ];
    expect(
      buildBreadcrumbTrail("/users/1/edit", definitions).map((b) => b.label),
    ).toStrictEqual(["Users", "User", "Edit"]);
    expect(
      buildBreadcrumbTrail("/users/new", definitions).map((b) => b.label),
    ).toStrictEqual(["Users", "New user"]);
  });

  test("does not change the trail array passed in", () => {
    const tail: Breadcrumb[] = [{ path: "/tail", label: "Tail" }];
    const result = buildBreadcrumbTrail("/users", breadcrumbsWithParents, tail);
    expect(tail).toStrictEqual([{ path: "/tail", label: "Tail" }]);
    expect(result.map((b) => b.label)).toStrictEqual(["Home", "Users", "Tail"]);
  });
});
