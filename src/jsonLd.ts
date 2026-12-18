import { isDevelopment } from "./env";
import type { Breadcrumb } from "./types";
import { matchBreadcrumbByPath, replacePathParams } from "./utils";

/**
 * A `ListItem` of a `schema.org/BreadcrumbList`.
 */
export interface BreadcrumbListItemJsonLd {
  "@type": "ListItem";
  /** Position in the list, from 1. */
  position: number;
  name: string;
  /** Absolute URL of the page. */
  item: string;
}

/**
 * A `schema.org/BreadcrumbList` as JSON-LD.
 */
export interface BreadcrumbListJsonLd {
  "@context": "https://schema.org";
  "@type": "BreadcrumbList";
  itemListElement: BreadcrumbListItemJsonLd[];
}

/**
 * Options for `buildBreadcrumbJsonLd`.
 * @typeParam TMeta Type of the breadcrumbs' `meta`.
 */
export interface BreadcrumbJsonLdOptions<TMeta = unknown> {
  /** Origin of the site, like `https://example.com`. */
  origin: string;
  /**
   * Base path of an app served under a subpath, like `/app`. It is put
   * between the origin and each breadcrumb's path.
   */
  basePath?: string | undefined;
  /**
   * The path the trail was built for, like `/users/1`, without the base path.
   * The current page gets this path as its URL, and a parent with `*` the
   * part of it that its path matches. Without it, such a breadcrumb is left out, and so is a parent
   * with a `{param}` that neither its params nor this path give a value.
   */
  currentPath?: string | undefined;
  /**
   * Gives the name of a breadcrumb, for example from an i18n key in `meta`.
   * Return `undefined` to leave the breadcrumb out. Without it, a string label
   * is used as it is, and a function label is called with the breadcrumb's
   * params and used if it returns a string or a number.
   */
  getName?: ((breadcrumb: Breadcrumb<TMeta>) => string | undefined) | undefined;
}

const trimTrailingSlashes = (value: string): string =>
  value.replace(/\/+$/, "");

const defaultName = (breadcrumb: Breadcrumb<unknown>): string | undefined => {
  const { label } = breadcrumb;
  if (typeof label === "string") return label;
  const name = label(breadcrumb.params ?? {});
  return typeof name === "string" || typeof name === "number"
    ? String(name)
    : undefined;
};

/**
 * Encodes what `new URL` would read as something else in a param value: `#`
 * starts a fragment, `?` a query, and a `%` without two hex digits after it is
 * no valid escape. Escapes like `%20` are kept, as path values aren't decoded.
 */
const encodeParams = (
  params: Record<string, string> | undefined,
): Record<string, string> | undefined =>
  params &&
  Object.fromEntries(
    Object.entries(params).map(([name, value]) => [
      name,
      value
        .replace(/%(?![0-9A-Fa-f]{2})/g, "%25")
        .replace(/#/g, "%23")
        .replace(/\?/g, "%3F"),
    ]),
  );

/** True if the definition path has a `{name}` that `params` gives no value. */
const hasUnfilledParam = (
  definitionPath: string,
  params: Record<string, string> | undefined,
): boolean =>
  [...definitionPath.matchAll(/\{([^/}]+)\}/g)].some(
    ([, name]) =>
      name === undefined ||
      params === undefined ||
      !Object.hasOwn(params, name),
  );

/**
 * Gives the path of a breadcrumb with its params filled in. A definition path
 * with `*`, `**` or a `{param}` without a value is taken from the current
 * path: the segments a parent's path matches when it has only `*`. The
 * current page always gets the current path, when there is one. Undefined if
 * that fails. Also used by `Breadcrumbs` for its links; not exported from the
 * package.
 */
export const resolvePath = (
  breadcrumb: Breadcrumb<unknown>,
  currentPath: string | undefined,
  isCurrentPage: boolean,
): string | undefined => {
  // The current page is the current path, whatever its params say
  if (isCurrentPage && currentPath !== undefined) return currentPath;
  const path = replacePathParams(
    breadcrumb.path,
    encodeParams(breadcrumb.params),
  );
  // Checked on the definition path, so a param value with `*` is no wildcard
  const hasWildcard = breadcrumb.path.includes("*");
  const unfilled = hasUnfilledParam(breadcrumb.path, breadcrumb.params);
  if (!hasWildcard && !unfilled) return path;
  if (currentPath === undefined) return undefined;
  // A parent's `{param}` that the current path didn't fill has no value
  if (unfilled) return undefined;
  // `**` matches any number of segments, so its part can't be told apart
  if (breadcrumb.path.includes("**")) return undefined;
  const segments = trimTrailingSlashes(breadcrumb.path).split("/").length;
  const prefix =
    trimTrailingSlashes(currentPath).split("/").slice(0, segments).join("/") ||
    "/";
  return matchBreadcrumbByPath(prefix, [breadcrumb]) ? prefix : undefined;
};

/** True if `origin` is an absolute URL, like `https://example.com`. */
const isAbsoluteUrl = (origin: string): boolean => {
  try {
    // `localhost:3000` parses with `localhost:` as the scheme, but has no origin
    return new URL(origin).origin !== "null";
  } catch {
    return false;
  }
};

/** Gives a valid URL, so characters like spaces in params are encoded. */
const toUrl = (url: string): string => {
  try {
    return new URL(url).href;
  } catch {
    return url;
  }
};

const warnLeftOut = (path: string, reason: string) => {
  if (isDevelopment()) {
    console.warn(
      `react-breadcrumble: the breadcrumb with the path "${path}" ${reason} for JSON-LD, so it is left out.`,
    );
  }
};

/**
 * Method to build a `schema.org/BreadcrumbList` as JSON-LD from a trail, for
 * search engines. Each item gets the breadcrumb's path with its params filled
 * in, after the origin and the base path, as an absolute URL. Characters that
 * a URL can't hold, like spaces, are encoded, and so are `#`, `?` and a lone
 * `%` in params. With `currentPath`, the current page gets that path.
 * In development builds, an origin that isn't an absolute URL gives a warning.
 * A breadcrumb without a name, or with an empty one, is left out. So is one
 * with a `*`, `**` or `{param}` that `currentPath` doesn't fill in. In development builds
 * a warning in the console names its path. The positions of the other items
 * stay in order, without gaps.
 * @param trail The trail, like the one from `useBreadcrumbTrail`
 * @param options The origin, the base path and how to name breadcrumbs
 * @returns The BreadcrumbList, to pass to `JSON.stringify`
 */
export const buildBreadcrumbJsonLd = <TMeta>(
  trail: readonly Breadcrumb<TMeta>[],
  {
    origin,
    basePath = "",
    currentPath,
    getName,
  }: BreadcrumbJsonLdOptions<TMeta>,
): BreadcrumbListJsonLd => {
  if (isDevelopment() && !isAbsoluteUrl(origin)) {
    console.warn(
      `react-breadcrumble: the origin "${origin}" passed for JSON-LD is not an absolute URL, so the item URLs aren't either. Pass it with the scheme, like "https://example.com".`,
    );
  }
  const trimmed = trimTrailingSlashes(basePath);
  // A base path without a leading slash would be glued onto the host
  const base =
    trimmed === "" || trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const prefix = trimTrailingSlashes(origin) + base;
  const itemListElement: BreadcrumbListItemJsonLd[] = [];

  trail.forEach((breadcrumb, index) => {
    const name = getName ? getName(breadcrumb) : defaultName(breadcrumb);
    if (name === undefined || name.trim() === "") {
      warnLeftOut(breadcrumb.path, "has no name. Pass getName to name it");
      return;
    }
    const path = resolvePath(
      breadcrumb,
      currentPath,
      index === trail.length - 1,
    );
    if (path === undefined) {
      warnLeftOut(
        breadcrumb.path,
        "has a *, ** or {param} that the current path doesn't fill in",
      );
      return;
    }
    itemListElement.push({
      "@type": "ListItem",
      position: itemListElement.length + 1,
      name,
      // The root of an app under a base path is the base path itself
      item: toUrl(base !== "" && path === "/" ? prefix : prefix + path),
    });
  });

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement,
  };
};
