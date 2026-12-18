import { createContext, useCallback, useMemo, useState } from "react";
import {
  type Breadcrumb,
  type BreadcrumbContextType,
  type BreadcrumbLabel,
  type BreadcrumbProviderProps,
} from "./types";
import { buildBreadcrumbTrail, stripBasePath } from "./utils";

// Replaced by bundlers. Undefined in a browser without a bundler.
declare const process: { env: { NODE_ENV?: string } } | undefined;

const isDevelopment = () =>
  typeof process !== "undefined" && process.env.NODE_ENV !== "production";

/**
 * Applies a new list of definitions to the current state. A breadcrumb changed
 * with `updateBreadcrumb` keeps its label and params if its path is still in
 * the new list. All other breadcrumbs come from the new list.
 */
const syncBreadcrumbs = (
  previous: Breadcrumb[],
  next: Breadcrumb[],
  current: Breadcrumb[],
): Breadcrumb[] =>
  next.map((definition) => {
    const before = previous.find((b) => b.path === definition.path);
    const now = current.find((b) => b.path === definition.path);
    // State holds the definition itself until the breadcrumb is updated
    return before && now && now !== before
      ? { ...definition, label: now.label, params: now.params }
      : definition;
  });

export const BreadcrumbContext = createContext<
  BreadcrumbContextType | undefined
>(undefined);

export const BreadcrumbProvider = ({
  children,
  breadcrumbs: initialBreadcrumbs,
  basePath = "",
}: BreadcrumbProviderProps) => {
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>(
    initialBreadcrumbs || [],
  );

  // Follow changes to the breadcrumbs prop, adjusting state during render
  const [previousInitial, setPreviousInitial] = useState(initialBreadcrumbs);
  if (initialBreadcrumbs !== previousInitial) {
    setPreviousInitial(initialBreadcrumbs);
    setBreadcrumbs(
      syncBreadcrumbs(
        previousInitial || [],
        initialBreadcrumbs || [],
        breadcrumbs,
      ),
    );
  }

  /**
   * Method to update a breadcrumb's label and parameters.
   */
  const updateBreadcrumb = useCallback(
    (
      path: string,
      newLabel: BreadcrumbLabel,
      params?: Record<string, string> | undefined,
    ) => {
      setBreadcrumbs((prevBreadcrumbs) => {
        if (isDevelopment() && !prevBreadcrumbs.some((b) => b.path === path)) {
          console.warn(
            `react-breadcrumble: updateBreadcrumb("${path}") changed nothing, because no breadcrumb has that path.`,
          );
        }
        return prevBreadcrumbs.map((b): Breadcrumb =>
          b.path === path ? { ...b, label: newLabel, params } : b,
        );
      });
    },
    [],
  );

  /**
   * Method to reset a breadcrumb to its initial state.
   */
  const resetBreadcrumb = useCallback(
    (path: string) => {
      const initialBreadcrumb = initialBreadcrumbs?.find(
        (b) => b.path === path,
      );
      if (initialBreadcrumb) {
        setBreadcrumbs((prevBreadcrumbs) =>
          prevBreadcrumbs.map((b) => (b.path === path ? initialBreadcrumb : b)),
        );
      }
    },
    [initialBreadcrumbs],
  );

  /**
   * Method to get the breadcrumb trail for a given path.
   * The base path is removed first. A path outside it gives an empty trail.
   */
  const getBreadcrumbTrail = useCallback(
    (currentPath: string) => {
      const path = stripBasePath(currentPath, basePath);
      return path === undefined ? [] : buildBreadcrumbTrail(path, breadcrumbs);
    },
    [breadcrumbs, basePath],
  );

  // Memoized so components using the context only re-render when it changes
  const value = useMemo(
    () => ({
      breadcrumbs,
      setBreadcrumbs,
      updateBreadcrumb,
      resetBreadcrumb,
      getBreadcrumbTrail,
    }),
    [breadcrumbs, updateBreadcrumb, resetBreadcrumb, getBreadcrumbTrail],
  );

  return (
    <BreadcrumbContext.Provider value={value}>
      {children}
    </BreadcrumbContext.Provider>
  );
};
