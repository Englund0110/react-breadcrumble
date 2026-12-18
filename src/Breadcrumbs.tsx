import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { useBreadcrumbs, useBreadcrumbTrail } from "./hooks";
import { resolvePath } from "./jsonLd";
import type { Breadcrumb } from "./types";
import { stripBasePath } from "./utils";

/**
 * What `renderLink` gets for each breadcrumb before the current page.
 * @typeParam TMeta Type of the breadcrumbs' `meta`.
 */
export interface BreadcrumbLinkProps<TMeta = unknown> {
  /**
   * The breadcrumb's path with its params filled in, like `/users/1`. It
   * doesn't include the provider's `basePath`, as routers add it themselves.
   */
  href: string;
  /** The breadcrumb's label, with a function label called with its params. */
  children: ReactNode;
  breadcrumb: Breadcrumb<TMeta>;
}

/**
 * Props for the Breadcrumbs component. Other props, like `className` or
 * `aria-label`, are passed to the `nav` element.
 * @typeParam TMeta Type of the breadcrumbs' `meta`.
 */
export interface BreadcrumbsProps<TMeta = unknown> extends Omit<
  ComponentPropsWithoutRef<"nav">,
  "children"
> {
  /** The current path, like `/users/1`, as passed to `useBreadcrumbTrail`. */
  pathname: string;
  /**
   * Renders the link of a breadcrumb, for example with your router's `Link`.
   * Without it, a plain `<a>` is rendered, with the provider's `basePath`
   * added to its `href`.
   */
  renderLink?: ((props: BreadcrumbLinkProps<TMeta>) => ReactNode) | undefined;
  /**
   * Shown before each breadcrumb after the first, hidden from screen readers.
   * Defaults to `/`. Pass `null` for none, for example to add it with CSS.
   */
  separator?: ReactNode;
}

const renderLabel = (breadcrumb: Breadcrumb<unknown>): ReactNode =>
  typeof breadcrumb.label === "function"
    ? breadcrumb.label(breadcrumb.params ?? {})
    : breadcrumb.label;

/**
 * True for a label that renders no text, like one set to `""` while data
 * loads. Such a breadcrumb would be a link without an accessible name.
 */
const isEmptyLabel = (label: ReactNode): boolean =>
  label === null ||
  label === undefined ||
  typeof label === "boolean" ||
  (typeof label === "string" && label.trim() === "");

/** Adds the base path to a path, so `/` under `/app` gives `/app`. */
const withBasePath = (path: string, basePath: string): string => {
  const base = basePath.replace(/\/+$/, "");
  if (base === "") return path;
  const prefix = base.startsWith("/") ? base : `/${base}`;
  return path === "/" ? prefix : prefix + path;
};

/**
 * Renders the trail for a path as an unstyled, accessible breadcrumb: a
 * `<nav aria-label="Breadcrumb">` with an ordered list. The current page is
 * the last item, as text with `aria-current="page"`. The other items are
 * links. A breadcrumb whose path can't be filled in from the current path,
 * like a parent with `**`, is shown as text. A breadcrumb with an empty
 * label, like one set to `""` while data loads, is left out. Renders nothing
 * for an empty trail. Must be used within a BreadcrumbProvider.
 * @typeParam TMeta Type of the breadcrumbs' `meta`. It is not checked, so it
 * must match the `meta` of the breadcrumbs passed to `BreadcrumbProvider`.
 */
export const Breadcrumbs = <TMeta,>({
  pathname,
  renderLink,
  separator = "/",
  ...navProps
}: BreadcrumbsProps<TMeta>) => {
  const { basePath = "" } = useBreadcrumbs<TMeta>();
  const trail = useBreadcrumbTrail<TMeta>(pathname);
  const currentPath = stripBasePath(pathname, basePath);
  const items = trail
    .map((breadcrumb, index) => ({
      breadcrumb,
      label: renderLabel(breadcrumb),
      isCurrentPage: index === trail.length - 1,
    }))
    .filter(({ label }) => !isEmptyLabel(label));
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" {...navProps}>
      <ol>
        {items.map(({ breadcrumb, label, isCurrentPage }, index) => {
          const href = isCurrentPage
            ? undefined
            : resolvePath(breadcrumb, currentPath, false);
          let content: ReactNode;
          if (isCurrentPage) {
            content = <span aria-current="page">{label}</span>;
          } else if (href === undefined) {
            content = label;
          } else if (renderLink) {
            content = renderLink({ href, children: label, breadcrumb });
          } else {
            content = <a href={withBasePath(href, basePath)}>{label}</a>;
          }
          return (
            <li key={breadcrumb.path}>
              {index > 0 && separator != null && (
                <span aria-hidden="true">{separator}</span>
              )}
              {content}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
