// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  BreadcrumbContext,
  BreadcrumbProvider,
} from "../src/BreadcrumbContext";
import { useBreadcrumbs } from "../src/hooks";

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
});
