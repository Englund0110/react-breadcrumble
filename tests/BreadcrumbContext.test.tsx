// @vitest-environment jsdom
import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test } from "vitest";
import { BreadcrumbProvider } from "../src/BreadcrumbContext";
import { useBreadcrumbs } from "../src/hooks";
import type { Breadcrumb } from "../src/types";
import { definitions, paths } from "./fixtures";

afterEach(cleanup);

const renderBreadcrumbs = (breadcrumbs?: Breadcrumb[]) =>
  renderHook(() => useBreadcrumbs(), {
    wrapper: ({ children }: { children: ReactNode }) =>
      breadcrumbs ? (
        <BreadcrumbProvider breadcrumbs={breadcrumbs}>
          {children}
        </BreadcrumbProvider>
      ) : (
        <BreadcrumbProvider>{children}</BreadcrumbProvider>
      ),
  });

const find = (list: Breadcrumb[], path: string) =>
  list.find((b) => b.path === path);

describe("BreadcrumbProvider", () => {
  test("renders its children", () => {
    render(
      <BreadcrumbProvider>
        <p>child</p>
      </BreadcrumbProvider>,
    );
    expect(screen.getByText("child")).toBeDefined();
  });

  test("provides the breadcrumbs passed in", () => {
    const { result } = renderBreadcrumbs(definitions);
    expect(paths(result.current.breadcrumbs)).toStrictEqual(paths(definitions));
  });

  test("provides an empty list without breadcrumbs", () => {
    const { result } = renderBreadcrumbs();
    expect(result.current.breadcrumbs).toStrictEqual([]);
  });

  describe("updateBreadcrumb", () => {
    test("changes the label and params of the breadcrumb with that path", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() =>
        result.current.updateBreadcrumb("/users/{id}", "Alice", [
          { key: "id", value: "1" },
        ]),
      );
      expect(find(result.current.breadcrumbs, "/users/{id}")).toStrictEqual({
        path: "/users/{id}",
        label: "Alice",
        parent: "/users",
        params: [{ key: "id", value: "1" }],
      });
    });

    test("leaves the other breadcrumbs unchanged", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() => result.current.updateBreadcrumb("/users/{id}", "Alice"));
      const others = result.current.breadcrumbs.filter(
        (b) => b.path !== "/users/{id}",
      );
      expect(others).toStrictEqual(
        definitions.filter((b) => b.path !== "/users/{id}"),
      );
    });

    test("changes nothing for a path without a definition", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() => result.current.updateBreadcrumb("/missing", "Missing"));
      expect(result.current.breadcrumbs).toStrictEqual(definitions);
    });

    test("does not change the breadcrumbs passed in", () => {
      const list: Breadcrumb[] = [{ path: "/a", label: "A" }];
      const { result } = renderBreadcrumbs(list);
      act(() => result.current.updateBreadcrumb("/a", "Changed"));
      expect(list).toStrictEqual([{ path: "/a", label: "A" }]);
    });
  });

  describe("resetBreadcrumb", () => {
    test("restores the breadcrumb passed in", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() =>
        result.current.updateBreadcrumb("/users/{id}", "Alice", [
          { key: "id", value: "1" },
        ]),
      );
      act(() => result.current.resetBreadcrumb("/users/{id}"));
      expect(find(result.current.breadcrumbs, "/users/{id}")).toStrictEqual(
        find(definitions, "/users/{id}"),
      );
    });

    test("leaves the other updated breadcrumbs unchanged", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() => {
        result.current.updateBreadcrumb("/users", "People");
        result.current.updateBreadcrumb("/users/{id}", "Alice");
      });
      act(() => result.current.resetBreadcrumb("/users/{id}"));
      expect(find(result.current.breadcrumbs, "/users")?.label).toBe("People");
    });

    test("changes nothing for a path without a definition", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() => result.current.updateBreadcrumb("/users", "People"));
      act(() => result.current.resetBreadcrumb("/missing"));
      expect(find(result.current.breadcrumbs, "/users")?.label).toBe("People");
    });
  });

  describe("setBreadcrumbs", () => {
    test("replaces all breadcrumbs", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() =>
        result.current.setBreadcrumbs([{ path: "/new", label: "New" }]),
      );
      expect(paths(result.current.breadcrumbs)).toStrictEqual(["/new"]);
    });
  });

  describe("getBreadcrumbTrail", () => {
    test.each([
      { path: "/does-not-exist", expected: [] },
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
    ])("builds the trail for $path", ({ path, expected }) => {
      const { result } = renderBreadcrumbs(definitions);
      expect(paths(result.current.getBreadcrumbTrail(path))).toStrictEqual(
        expected,
      );
    });

    test("reflects updated labels and params", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() =>
        result.current.updateBreadcrumb("/users/{id}", "Alice", [
          { key: "id", value: "1" },
        ]),
      );
      const user = result.current.getBreadcrumbTrail("/users/1").at(-1);
      expect(user?.label).toBe("Alice");
      expect(user?.params).toStrictEqual([{ key: "id", value: "1" }]);
    });

    test("uses breadcrumbs set with setBreadcrumbs", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() =>
        result.current.setBreadcrumbs([
          { path: "/", label: "Home" },
          { path: "/new", label: "New", parent: "/" },
        ]),
      );
      expect(paths(result.current.getBreadcrumbTrail("/new"))).toStrictEqual([
        "/",
        "/new",
      ]);
    });
  });
});
