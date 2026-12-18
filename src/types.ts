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
 * @typeParam TMeta Type of `meta`, for data of your own like icons or i18n keys.
 */
export interface Breadcrumb<TMeta = unknown> {
  label: BreadcrumbLabel;
  path: string;
  params?: Record<string, string> | undefined;
  parent?: string | undefined;
  /**
   * Data of your own, like an icon or an i18n key. The library passes it
   * along and doesn't read it.
   */
  meta?: TMeta | undefined;
  /**
   * Leaves the breadcrumb out of the trail of its children. It still links
   * them to its parent, so the rest of the trail is kept. On its own path,
   * it is still the last item of the trail.
   */
  hidden?: boolean | undefined;
}

/**
 * A new list of breadcrumbs, or a function that gets the current list and
 * returns the new one, like React's `SetStateAction`.
 *
 * Methods are checked bivariantly, so with `setBreadcrumbs` as a method and
 * the function written as one, a `BreadcrumbContextType<TMeta>` can be used
 * where a `BreadcrumbContextType` is expected. React's own types use the
 * same pattern for event handlers.
 */
type BreadcrumbsAction<TMeta> =
  | Breadcrumb<TMeta>[]
  | {
      bivarianceHack(breadcrumbs: Breadcrumb<TMeta>[]): Breadcrumb<TMeta>[];
    }["bivarianceHack"];

/**
 * Type for the Breadcrumb Context.
 */
export interface BreadcrumbContextType<TMeta = unknown> {
  breadcrumbs: Breadcrumb<TMeta>[];
  setBreadcrumbs(action: BreadcrumbsAction<TMeta>): void;
  updateBreadcrumb: (
    path: string,
    newLabel: BreadcrumbLabel,
    params?: Record<string, string>,
  ) => void;
  resetBreadcrumb: (path: string) => void;
  getBreadcrumbTrail: (currentPath: string) => Breadcrumb<TMeta>[];
  /**
   * The provider's `basePath`. `BreadcrumbJsonLd` adds it to the URLs.
   * Optional, so a value passed directly to `BreadcrumbContext` can leave it out.
   */
  basePath?: string | undefined;
}

/**
 * Props for the BreadcrumbProvider component.
 */
export interface BreadcrumbProviderProps<TMeta = unknown> {
  /**
   * The breadcrumb definitions. When a list with different contents is
   * passed, the provider follows it. Labels and params set with
   * `updateBreadcrumb` are kept until `resetBreadcrumb` is called.
   */
  breadcrumbs?: Breadcrumb<TMeta>[];
  /**
   * Base path of an app served under a subpath, like `/app`. It is removed
   * from the path passed to `getBreadcrumbTrail` before matching, so the
   * definitions are written without it. A path outside the base path gives
   * an empty trail.
   */
  basePath?: string | undefined;
  children: React.ReactNode;
}
