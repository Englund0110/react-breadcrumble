import { useContext, useEffect } from "react";
import { BreadcrumbContext } from "./BreadcrumbContext";

/**
 * Hook to access breadcrumb context methods and state.
 * @returns
 */
export const useBreadcrumbs = () => {
  const context = useContext(BreadcrumbContext);
  if (!context) {
    throw new Error("useBreadcrumbs must be used within a BreadcrumbProvider");
  }
  return context;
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
