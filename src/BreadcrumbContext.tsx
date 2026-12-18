import { createContext, useCallback, useMemo, useState } from "react";
import {
  type Breadcrumb,
  type BreadcrumbContextType,
  type BreadcrumbLabel,
  type BreadcrumbProviderProps,
} from "./types";
import { buildBreadcrumbTrail } from "./utils";

export const BreadcrumbContext = createContext<
  BreadcrumbContextType | undefined
>(undefined);

export const BreadcrumbProvider = ({
  children,
  breadcrumbs: initialBreadcrumbs,
}: BreadcrumbProviderProps) => {
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>(
    initialBreadcrumbs || [],
  );

  /**
   * Method to update a breadcrumb's label and parameters.
   */
  const updateBreadcrumb = useCallback(
    (
      path: string,
      newLabel: BreadcrumbLabel,
      params?: Record<string, string> | undefined,
    ) => {
      setBreadcrumbs((prevBreadcrumbs) =>
        prevBreadcrumbs.map((b): Breadcrumb =>
          b.path === path ? { ...b, label: newLabel, params } : b,
        ),
      );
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
   */
  const getBreadcrumbTrail = useCallback(
    (currentPath: string) => {
      return buildBreadcrumbTrail(currentPath, breadcrumbs);
    },
    [breadcrumbs],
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
