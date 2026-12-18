// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, expectTypeOf, test, vi } from "vitest";
import {
  BreadcrumbContext,
  BreadcrumbProvider,
} from "../src/BreadcrumbContext";
import { useBreadcrumb, useBreadcrumbs } from "../src/hooks";
import type { Breadcrumb, BreadcrumbContextType } from "../src/types";
import { definitions } from "./fixtures";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useBreadcrumbs", () => {
  test("throws outside a BreadcrumbProvider", () => {
    // React logs the error thrown during render; keep the test output clean
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => renderHook(() => useBreadcrumbs())).toThrow(
      "useBreadcrumbs must be used within a BreadcrumbProvider",
    );
  });

  test("returns the context of the nearest provider", () => {
    const { result } = renderHook(() => useBreadcrumbs(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <BreadcrumbProvider breadcrumbs={[{ path: "/", label: "Home" }]}>
          {children}
        </BreadcrumbProvider>
      ),
    });
    expect(result.current.breadcrumbs).toStrictEqual([
      { path: "/", label: "Home" },
    ]);
  });

  test("gives meta the type passed in", () => {
    const meta = { icon: "home" };
    const { result } = renderHook(() => useBreadcrumbs<{ icon: string }>(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <BreadcrumbProvider breadcrumbs={[{ path: "/", label: "Home", meta }]}>
          {children}
        </BreadcrumbProvider>
      ),
    });
    const [home] = result.current.breadcrumbs;
    expectTypeOf(home?.meta).toEqualTypeOf<{ icon: string } | undefined>();
    expect(home?.meta).toBe(meta);
  });

  test("returns a value provided directly through BreadcrumbContext", () => {
    const value = {
      breadcrumbs: [],
      setBreadcrumbs: () => undefined,
      updateBreadcrumb: () => undefined,
      resetBreadcrumb: () => undefined,
      getBreadcrumbTrail: () => [],
    };
    const { result } = renderHook(() => useBreadcrumbs(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <BreadcrumbContext.Provider value={value}>
          {children}
        </BreadcrumbContext.Provider>
      ),
    });
    expect(result.current).toBe(value);
  });

  test("returns a typed value provided directly through BreadcrumbContext", () => {
    const value: BreadcrumbContextType<{ icon: string }> = {
      breadcrumbs: [{ path: "/", label: "Home", meta: { icon: "home" } }],
      setBreadcrumbs: () => undefined,
      updateBreadcrumb: () => undefined,
      resetBreadcrumb: () => undefined,
      getBreadcrumbTrail: () => [],
    };
    const { result } = renderHook(() => useBreadcrumbs<{ icon: string }>(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <BreadcrumbContext.Provider value={value}>
          {children}
        </BreadcrumbContext.Provider>
      ),
    });
    expect(result.current).toBe(value);
  });
});

interface UseBreadcrumbProps {
  path: string;
  label: string;
  params?: Record<string, string>;
}

const userProps: UseBreadcrumbProps = {
  path: "/users/{id}",
  label: "Jane",
  params: { id: "1" },
};

// Calls useBreadcrumb, and returns the context to check what it changed
const renderUseBreadcrumb = (initialProps: UseBreadcrumbProps) =>
  renderHook(
    ({ path, label, params }: UseBreadcrumbProps) => {
      useBreadcrumb(path, label, params);
      return useBreadcrumbs();
    },
    {
      initialProps,
      wrapper: ({ children }: { children: ReactNode }) => (
        <BreadcrumbProvider breadcrumbs={definitions}>
          {children}
        </BreadcrumbProvider>
      ),
    },
  );

// Calls useBreadcrumb with a context of mocks, to check the calls it makes
const renderWithMockContext = (initialProps: UseBreadcrumbProps) => {
  const value: BreadcrumbContextType = {
    breadcrumbs: [],
    setBreadcrumbs: vi.fn(),
    updateBreadcrumb: vi.fn(),
    resetBreadcrumb: vi.fn(),
    getBreadcrumbTrail: vi.fn(() => []),
  };
  const hook = renderHook(
    ({ path, label, params }: UseBreadcrumbProps) =>
      useBreadcrumb(path, label, params),
    {
      initialProps,
      wrapper: ({ children }: { children: ReactNode }) => (
        <BreadcrumbContext.Provider value={value}>
          {children}
        </BreadcrumbContext.Provider>
      ),
    },
  );
  return { ...hook, value };
};

const find = (list: Breadcrumb[], path: string) =>
  list.find((b) => b.path === path);

describe("useBreadcrumb", () => {
  test("throws outside a BreadcrumbProvider", () => {
    // React logs the error thrown during render; keep the test output clean
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => renderHook(() => useBreadcrumb("/", "Home"))).toThrow(
      "useBreadcrumbs must be used within a BreadcrumbProvider",
    );
  });

  test("sets the label and params on mount", () => {
    const { result } = renderUseBreadcrumb(userProps);
    expect(find(result.current.breadcrumbs, "/users/{id}")).toStrictEqual({
      path: "/users/{id}",
      label: "Jane",
      params: { id: "1" },
      parent: "/users",
    });
  });

  test("sets the label without params", () => {
    const { result } = renderUseBreadcrumb({ path: "/users", label: "People" });
    const breadcrumb = find(result.current.breadcrumbs, "/users");
    expect(breadcrumb?.label).toBe("People");
    expect(breadcrumb?.params).toBeUndefined();
  });

  test("updates the breadcrumb when the label changes", () => {
    const { result, rerender } = renderUseBreadcrumb(userProps);
    rerender({ ...userProps, label: "John" });
    expect(find(result.current.breadcrumbs, "/users/{id}")?.label).toBe("John");
  });

  test("updates the breadcrumb when the params change", () => {
    const { result, rerender } = renderUseBreadcrumb(userProps);
    rerender({ ...userProps, params: { id: "2" } });
    expect(
      find(result.current.breadcrumbs, "/users/{id}")?.params,
    ).toStrictEqual({ id: "2" });
  });

  test("resets the previous path when the path changes", () => {
    const { result, rerender } = renderUseBreadcrumb(userProps);
    rerender({ path: "/users", label: "People" });
    expect(find(result.current.breadcrumbs, "/users/{id}")).toStrictEqual(
      find(definitions, "/users/{id}"),
    );
    expect(find(result.current.breadcrumbs, "/users")?.label).toBe("People");
  });

  test("calls updateBreadcrumb with the path, label and params", () => {
    const { value } = renderWithMockContext(userProps);
    expect(value.updateBreadcrumb).toHaveBeenCalledExactlyOnceWith(
      "/users/{id}",
      "Jane",
      { id: "1" },
    );
  });

  test("doesn't update again for new params with the same values", () => {
    const { value, rerender } = renderWithMockContext(userProps);
    rerender({ ...userProps, params: { id: "1" } });
    rerender({ ...userProps, params: { id: "1" } });
    expect(value.updateBreadcrumb).toHaveBeenCalledOnce();
    expect(value.resetBreadcrumb).not.toHaveBeenCalled();
  });

  test("resets the breadcrumb on unmount", () => {
    const { value, unmount } = renderWithMockContext(userProps);
    act(() => unmount());
    expect(value.resetBreadcrumb).toHaveBeenCalledExactlyOnceWith(
      "/users/{id}",
    );
  });
});
