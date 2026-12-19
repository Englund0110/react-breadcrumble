// @vitest-environment jsdom
import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { BreadcrumbProvider } from "../src/BreadcrumbContext";
import { useBreadcrumb, useBreadcrumbs } from "../src/hooks";
import type { Breadcrumb } from "../src/types";
import { definitions, paths } from "./fixtures";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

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

/** Renders the provider with a list that `setList` replaces, as a parent would. */
const renderChangingBreadcrumbs = (initial: Breadcrumb[]) => {
  let list = initial;
  const rendered = renderHook(() => useBreadcrumbs(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <BreadcrumbProvider breadcrumbs={list}>{children}</BreadcrumbProvider>
    ),
  });
  const setList = (next: Breadcrumb[]) => {
    list = next;
    rendered.rerender();
  };
  return { ...rendered, setList };
};

const mockWarn = () =>
  vi.spyOn(console, "warn").mockImplementation(() => undefined);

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

  test("provides the base path passed in", () => {
    const { result } = renderHook(() => useBreadcrumbs(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <BreadcrumbProvider basePath="/app">{children}</BreadcrumbProvider>
      ),
    });
    expect(result.current.basePath).toBe("/app");
  });

  test("provides an empty base path without one", () => {
    const { result } = renderBreadcrumbs();
    expect(result.current.basePath).toBe("");
  });

  test("keeps the same context value when re-rendered without changes", () => {
    const { result, rerender } = renderBreadcrumbs(definitions);
    const before = result.current;
    rerender();
    expect(result.current).toBe(before);
  });

  test("follows changes to the breadcrumbs passed in", () => {
    const { result, setList } = renderChangingBreadcrumbs([
      { path: "/a", label: "A" },
      { path: "/b", label: "B" },
    ]);
    setList([
      { path: "/a", label: "New A" },
      { path: "/c", label: "C" },
    ]);
    expect(result.current.breadcrumbs).toStrictEqual([
      { path: "/a", label: "New A" },
      { path: "/c", label: "C" },
    ]);
  });

  test.each([
    { name: "hidden", change: { hidden: true } },
    { name: "meta", change: { meta: { icon: "a" } } },
  ])("follows a change to $name in the breadcrumbs passed in", ({ change }) => {
    const { result, setList } = renderChangingBreadcrumbs([
      { path: "/a", label: "A" },
    ]);
    setList([{ path: "/a", label: "A", ...change }]);
    expect(result.current.breadcrumbs).toStrictEqual([
      { path: "/a", label: "A", ...change },
    ]);
  });

  test("keeps updated labels and params for paths that still exist", () => {
    const { result, setList } = renderChangingBreadcrumbs([
      { path: "/a", label: "A" },
    ]);
    act(() => result.current.updateBreadcrumb("/a", "Updated", { id: "1" }));
    setList([{ path: "/a", label: "New A", parent: "/" }]);
    expect(find(result.current.breadcrumbs, "/a")).toStrictEqual({
      path: "/a",
      label: "Updated",
      params: { id: "1" },
      parent: "/",
    });
  });

  test("restores updated labels for paths that are removed and added back", () => {
    const { result, setList } = renderChangingBreadcrumbs([
      { path: "/a", label: "A" },
    ]);
    act(() => result.current.updateBreadcrumb("/a", "Updated"));
    setList([]);
    expect(find(result.current.breadcrumbs, "/a")).toBeUndefined();
    setList([{ path: "/a", label: "A" }]);
    expect(find(result.current.breadcrumbs, "/a")?.label).toBe("Updated");
  });

  test("uses the new definition after a reset", () => {
    const { result, setList } = renderChangingBreadcrumbs([
      { path: "/a", label: "A" },
    ]);
    act(() => result.current.updateBreadcrumb("/a", "Updated"));
    act(() => result.current.resetBreadcrumb("/a"));
    setList([{ path: "/a", label: "New A" }]);
    expect(find(result.current.breadcrumbs, "/a")?.label).toBe("New A");
  });

  test("keeps its state when given a new list with the same contents", () => {
    const { result, setList } = renderChangingBreadcrumbs([
      { path: "/a", label: "A" },
    ]);
    act(() => result.current.updateBreadcrumb("/a", "Updated"));
    const before = result.current;
    setList([{ path: "/a", label: "A" }]);
    expect(result.current).toBe(before);
  });

  test("keeps its state when given a new meta object with the same values", () => {
    const { result, setList } = renderChangingBreadcrumbs([
      { path: "/a", label: "A", meta: { icon: "a" } },
    ]);
    act(() => result.current.updateBreadcrumb("/a", "Updated"));
    const before = result.current;
    setList([{ path: "/a", label: "A", meta: { icon: "a" } }]);
    expect(result.current).toBe(before);
  });

  test("applies the new definition to a breadcrumb set with useBreadcrumb", () => {
    let list: Breadcrumb[] = [
      { path: "/users", label: "Users" },
      { path: "/users/{id}", label: "User", parent: "/users" },
    ];
    const { result, rerender } = renderHook(
      () => {
        useBreadcrumb("/users/{id}", "Alice");
        return useBreadcrumbs();
      },
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <BreadcrumbProvider breadcrumbs={list}>{children}</BreadcrumbProvider>
        ),
      },
    );
    list = [
      { path: "/people", label: "People" },
      { path: "/users/{id}", label: "User", parent: "/people" },
    ];
    rerender();
    expect(find(result.current.breadcrumbs, "/users/{id}")).toStrictEqual({
      path: "/users/{id}",
      label: "Alice",
      params: undefined,
      parent: "/people",
    });
  });

  test("applies a label set with useBreadcrumb when its definition arrives later", () => {
    mockWarn();
    let list: Breadcrumb[] = [];
    const { result, rerender } = renderHook(
      () => {
        useBreadcrumb("/users/{id}", "Alice");
        return useBreadcrumbs();
      },
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <BreadcrumbProvider breadcrumbs={list}>{children}</BreadcrumbProvider>
        ),
      },
    );
    list = [{ path: "/users/{id}", label: "User" }];
    rerender();
    expect(find(result.current.breadcrumbs, "/users/{id}")?.label).toBe(
      "Alice",
    );
  });

  test("keeps the same functions after a state change", () => {
    const { result } = renderBreadcrumbs(definitions);
    const { updateBreadcrumb, resetBreadcrumb } = result.current;
    act(() => result.current.updateBreadcrumb("/users", "People"));
    expect(result.current.updateBreadcrumb).toBe(updateBreadcrumb);
    expect(result.current.resetBreadcrumb).toBe(resetBreadcrumb);
  });

  describe("updateBreadcrumb", () => {
    test("changes the label and params of the breadcrumb with that path", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() =>
        result.current.updateBreadcrumb("/users/{id}", "Alice", { id: "1" }),
      );
      expect(find(result.current.breadcrumbs, "/users/{id}")).toStrictEqual({
        path: "/users/{id}",
        label: "Alice",
        parent: "/users",
        params: { id: "1" },
      });
    });

    test("keeps the meta and hidden of the breadcrumb", () => {
      const meta = { icon: "user" };
      const { result } = renderBreadcrumbs([
        { path: "/users/{id}", label: "User", meta, hidden: true },
      ]);
      act(() => result.current.updateBreadcrumb("/users/{id}", "Alice"));
      const user = find(result.current.breadcrumbs, "/users/{id}");
      expect(user?.meta).toBe(meta);
      expect(user?.hidden).toBe(true);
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
      mockWarn();
      const { result } = renderBreadcrumbs(definitions);
      act(() => result.current.updateBreadcrumb("/missing", "Missing"));
      expect(result.current.breadcrumbs).toStrictEqual(definitions);
    });

    test("warns in development for a path without a definition", () => {
      const warn = mockWarn();
      const { result } = renderBreadcrumbs(definitions);
      act(() => result.current.updateBreadcrumb("/missing", "Missing"));
      expect(warn).toHaveBeenCalledOnce();
      expect(warn.mock.calls[0]?.[0]).toContain("/missing");
    });

    test("does not warn for a path with a definition", () => {
      const warn = mockWarn();
      const { result } = renderBreadcrumbs(definitions);
      act(() => result.current.updateBreadcrumb("/users/{id}", "Alice"));
      expect(warn).not.toHaveBeenCalled();
    });

    test("does not warn in production", () => {
      vi.stubEnv("NODE_ENV", "production");
      const warn = mockWarn();
      const { result } = renderBreadcrumbs(definitions);
      act(() => result.current.updateBreadcrumb("/missing", "Missing"));
      expect(warn).not.toHaveBeenCalled();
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
        result.current.updateBreadcrumb("/users/{id}", "Alice", { id: "1" }),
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

    test("restores from the latest breadcrumbs passed in", () => {
      let list: Breadcrumb[] = [{ path: "/a", label: "First" }];
      const { result, rerender } = renderHook(() => useBreadcrumbs(), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <BreadcrumbProvider breadcrumbs={list}>{children}</BreadcrumbProvider>
        ),
      });
      list = [{ path: "/a", label: "Second" }];
      rerender();
      act(() => result.current.resetBreadcrumb("/a"));
      expect(find(result.current.breadcrumbs, "/a")?.label).toBe("Second");
    });

    test("changes nothing for a path without a definition", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() => result.current.updateBreadcrumb("/users", "People"));
      act(() => result.current.resetBreadcrumb("/missing"));
      expect(find(result.current.breadcrumbs, "/users")?.label).toBe("People");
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
        result.current.updateBreadcrumb("/users/{id}", "Alice", { id: "1" }),
      );
      const user = result.current.getBreadcrumbTrail("/users/1").at(-1);
      expect(user?.label).toBe("Alice");
      expect(user?.params).toStrictEqual({ id: "1" });
    });

    test("fills params from the path", () => {
      const { result } = renderBreadcrumbs([
        { path: "/users/{userId}", label: "User" },
        {
          path: "/users/{userId}/posts",
          label: "Posts",
          parent: "/users/{userId}",
        },
      ]);
      const trail = result.current.getBreadcrumbTrail("/users/123/posts");
      expect(find(trail, "/users/{userId}")?.params).toStrictEqual({
        userId: "123",
      });
    });

    test("keeps a function label set with updateBreadcrumb", () => {
      const { result } = renderBreadcrumbs(definitions);
      const label = ({ id }: Record<string, string>) => `User ${id}`;
      act(() => result.current.updateBreadcrumb("/users/{id}", label));
      const user = result.current.getBreadcrumbTrail("/users/1").at(-1);
      expect(user?.label).toBe(label);
      expect(user?.params).toStrictEqual({ id: "1" });
    });

    test("keeps updated params over values from the path", () => {
      const { result } = renderBreadcrumbs(definitions);
      act(() =>
        result.current.updateBreadcrumb("/users/{id}", "Alice", { id: "9" }),
      );
      const user = result.current.getBreadcrumbTrail("/users/1").at(-1);
      expect(user?.params).toStrictEqual({ id: "9" });
    });

    test("leaves out hidden parents", () => {
      const { result } = renderBreadcrumbs([
        { path: "/", label: "Home" },
        { path: "/users", label: "Users", parent: "/", hidden: true },
        { path: "/users/{id}", label: "User", parent: "/users" },
      ]);
      expect(
        paths(result.current.getBreadcrumbTrail("/users/1")),
      ).toStrictEqual(["/", "/users/{id}"]);
    });

    test.each([
      { path: "/app/users/1", expected: ["/", "/users", "/users/{id}"] },
      { path: "/app", expected: ["/"] },
      { path: "/users/1", expected: [] },
    ])("strips the base path from $path", ({ path, expected }) => {
      const { result } = renderHook(() => useBreadcrumbs(), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <BreadcrumbProvider breadcrumbs={definitions} basePath="/app">
            {children}
          </BreadcrumbProvider>
        ),
      });
      expect(paths(result.current.getBreadcrumbTrail(path))).toStrictEqual(
        expected,
      );
    });
  });
});
