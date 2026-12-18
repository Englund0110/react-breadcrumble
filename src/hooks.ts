import { useContext, useEffect, useMemo } from "react";
import { BreadcrumbContext } from "./BreadcrumbContext";
import type { Breadcrumb, BreadcrumbContextType } from "./types";

/**
 * Hook to access breadcrumb context methods and state.
 * @typeParam TMeta Type of the breadcrumbs' `meta`. It is not checked: it
 * must match the `meta` of the breadcrumbs passed to `BreadcrumbProvider`.
 */
export const useBreadcrumbs = <TMeta = unknown>() => {
  const context = useContext(BreadcrumbContext);
  if (!context) {
    throw new Error("useBreadcrumbs must be used within a BreadcrumbProvider");
  }
  return context as BreadcrumbContextType<TMeta>;
};

/**
 * Hook to get the breadcrumb trail for a path. The trail is memoized, and
 * built again only when the path, the breadcrumbs or the provider's
 * `basePath` change. The same array is returned until then, so it is
 * readonly. Copy it before changing it, for example with `trail.slice()`.
 * @param pathname The current path, like `/users/1`
 * @typeParam TMeta Type of the breadcrumbs' `meta`. It is not checked, so it
 * must match the `meta` of the breadcrumbs passed to `BreadcrumbProvider`.
 */
export const useBreadcrumbTrail = <TMeta = unknown>(
  pathname: string,
): readonly Breadcrumb<TMeta>[] => {
  const { getBreadcrumbTrail } = useBreadcrumbs<TMeta>();
  return useMemo(
    () => getBreadcrumbTrail(pathname),
    [getBreadcrumbTrail, pathname],
  );
};

/**
 * Hook to set a breadcrumb's label and params while a component is mounted.
 * Updates the breadcrumb when the label or params change, and resets it to
 * its initial state on unmount.
 * Params are compared by value, so a new object with the same values doesn't
 * update the breadcrumb again.
 * @param path The definition path of the breadcrumb, like `/users/{id}`
 * @param label The label to show
 * @param params Params for the breadcrumb. They take precedence over the
 * values read from the current path.
 */
export const useBreadcrumb = (
  path: string,
  label: string,
  params?: Record<string, string>,
) => {
  const { updateBreadcrumb, resetBreadcrumb } = useBreadcrumbs();
  // A string can be compared by value, so the effect only runs on real changes
  const paramsKey = params === undefined ? undefined : JSON.stringify(params);

  useEffect(() => {
    updateBreadcrumb(
      path,
      label,
      paramsKey === undefined
        ? undefined
        : (JSON.parse(paramsKey) as Record<string, string>),
    );
    return () => {
      resetBreadcrumb(path);
    };
  }, [path, label, paramsKey, updateBreadcrumb, resetBreadcrumb]);
};
