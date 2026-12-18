import type { ReactNode } from "react";

/**
 * Label of a breadcrumb: a string, or a function that gets the breadcrumb's
 * params and returns what to show. In the trail, the function gets the params
 * filled in from the current path.
 */
export type BreadcrumbLabel =
  string | ((params: Record<string, string>) => ReactNode);

/**
 * Type representing a single breadcrumb.
 */
export interface Breadcrumb {
  label: BreadcrumbLabel;
  path: string;
  params?: Record<string, string> | undefined;
  parent?: string | undefined;
}

/**
 * Type for the Breadcrumb Context.
 */
export interface BreadcrumbContextType {
  breadcrumbs: Breadcrumb[];
  setBreadcrumbs: React.Dispatch<React.SetStateAction<Breadcrumb[]>>;
  updateBreadcrumb: (
    path: string,
    newLabel: BreadcrumbLabel,
    params?: Record<string, string>,
  ) => void;
  resetBreadcrumb: (path: string) => void;
  getBreadcrumbTrail: (currentPath: string) => Breadcrumb[];
}

/**
 * Props for the BreadcrumbProvider component.
 */
export interface BreadcrumbProviderProps {
  /**
   * The breadcrumb definitions. When a list with different contents is
   * passed, the provider follows it. Labels and params set with
   * `updateBreadcrumb` are kept for paths that are still in the new list.
   */
  breadcrumbs?: Breadcrumb[];
  /**
   * Base path of an app served under a subpath, like `/app`. It is removed
   * from the path passed to `getBreadcrumbTrail` before matching, so the
   * definitions are written without it. A path outside the base path gives
   * an empty trail.
   */
  basePath?: string | undefined;
  children: React.ReactNode;
}
