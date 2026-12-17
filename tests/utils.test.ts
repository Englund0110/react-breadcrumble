import { describe, expect, test } from "vitest";
import {
  buildBreadcrumbTrail,
  matchBreadcrumbByPath,
  replacePathParams,
} from "../src/utils";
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

  test("stops when a parent has no definition", () => {
    const list = [{ path: "/a", label: "A", parent: "/missing" }];
    expect(paths(buildBreadcrumbTrail("/a", list))).toStrictEqual(["/a"]);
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
