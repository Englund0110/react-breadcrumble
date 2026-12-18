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
  breadcrumbs?: Breadcrumb[];
  children: React.ReactNode;
}
