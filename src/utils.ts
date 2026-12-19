import { type Breadcrumb } from "./types";

// Matches the pattern tokens in a definition path: `{param}`, `**` and `*`.
const PATTERN_TOKEN = /(\{[^/}]+\}|\*\*|\*)/;

/**
 * Removes trailing slashes, so `/users/` and `/users` are the same path.
 * The root path `/` is kept.
 */
const trimTrailingSlash = (path: string): string =>
  path.replace(/(.)\/+$/, "$1");

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const regexCache = new Map<string, RegExp>();

/**
 * Turns a definition path into a regex. `{param}` and `*` match one segment,
 * `**` matches one or more segments. Everything else matches literally.
 * Trailing slashes are ignored.
 */
const toRegExp = (definitionPath: string): RegExp => {
  let regex = regexCache.get(definitionPath);
  if (!regex) {
    const source = trimTrailingSlash(definitionPath)
      .split(PATTERN_TOKEN)
      .map((part, index) => {
        // split() with a capture group puts the tokens at odd indexes
        if (index % 2 === 0) return escapeRegExp(part);
        return part === "**" ? "(.+)" : "([^/]+)";
      })
      .join("");
    regex = new RegExp(`^${source}$`);
    regexCache.set(definitionPath, regex);
  }
  return regex;
};

/**
 * Ranks each segment of a definition path: static (2) beats `{param}` (1),
 * which beats `*` (0), which beats `**` (-1).
 */
const segmentRanks = (definitionPath: string): number[] =>
  trimTrailingSlash(definitionPath)
    .split("/")
    .map((segment) => {
      if (segment.includes("**")) return -1;
      if (segment.includes("*")) return 0;
      if (PATTERN_TOKEN.test(segment)) return 1;
      return 2;
    });

/**
 * Compares two definition paths segment by segment, from left to right.
 * Returns a positive number if `a` is more specific than `b`.
 */
const compareSpecificity = (a: string, b: string): number => {
  const ranksA = segmentRanks(a);
  const ranksB = segmentRanks(b);
  const length = Math.max(ranksA.length, ranksB.length);
  for (let i = 0; i < length; i++) {
    const difference = (ranksA[i] ?? 0) - (ranksB[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
};

/**
 * Method to match a breadcrumb by path, supporting dynamic segments and wildcards.
 * `{param}` and `*` match one segment, `**` matches one or more segments.
 * Trailing slashes are ignored, so `/users/` matches `/users`.
 * If several definitions match, the most specific one wins: static segments
 * beat `{param}` segments, which beat `*`, which beats `**`. On a tie, the
 * first one in the list wins.
 * @param path The path to match
 * @param definitions The list of breadcrumb definitions
 * @returns The matched Breadcrumb or undefined
 */
export const matchBreadcrumbByPath = <TMeta>(
  path: string,
  definitions: Breadcrumb<TMeta>[],
): Breadcrumb<TMeta> | undefined => {
  const trimmed = trimTrailingSlash(path);
  let best: Breadcrumb<TMeta> | undefined;
  for (const breadcrumb of definitions) {
    if (!toRegExp(breadcrumb.path).test(trimmed)) continue;
    if (!best || compareSpecificity(breadcrumb.path, best.path) > 0) {
      best = breadcrumb;
    }
  }
  return best;
};

/**
 * Finds the definition a `parent` value refers to: the definition with exactly
 * that path, or else the definition that matches it.
 */
const findParent = <TMeta>(
  parent: string,
  definitions: Breadcrumb<TMeta>[],
): Breadcrumb<TMeta> | undefined =>
  definitions.find((breadcrumb) => breadcrumb.path === parent) ??
  matchBreadcrumbByPath(parent, definitions);

/**
 * Returns the pattern tokens of a definition path in order, with the name for
 * a `{param}` and `undefined` for a `*` or `**`.
 */
const paramNames = (definitionPath: string): (string | undefined)[] =>
  definitionPath
    .split(PATTERN_TOKEN)
    // split() with a capture group puts the tokens at odd indexes
    .filter((_, index) => index % 2 === 1)
    .map((token) => (token.startsWith("{") ? token.slice(1, -1) : undefined));

/**
 * Reads the `{param}` values from a path, by name, using the definition path
 * it matched. If a name is used twice, the first value is kept.
 * Values are kept as they are in the path, without decoding.
 */
const readPathParams = (
  path: string,
  definitionPath: string,
): Record<string, string> => {
  const params: Record<string, string> = {};
  const values =
    toRegExp(definitionPath).exec(trimTrailingSlash(path))?.slice(1) ?? [];
  paramNames(definitionPath).forEach((name, index) => {
    const value = values[index];
    if (name === undefined || value === undefined) return;
    if (!Object.hasOwn(params, name)) params[name] = value;
  });
  return params;
};

/**
 * Gives a breadcrumb the values from `pathParams` for the `{param}` names in
 * its path. Params already set on the breadcrumb take precedence.
 * Returns the breadcrumb itself if there is nothing to fill in.
 */
const fillParams = <TMeta>(
  breadcrumb: Breadcrumb<TMeta>,
  pathParams: Record<string, string>,
): Breadcrumb<TMeta> => {
  const filled: Record<string, string> = {};
  for (const name of paramNames(breadcrumb.path)) {
    if (name !== undefined && Object.hasOwn(pathParams, name)) {
      filled[name] = pathParams[name] ?? "";
    }
  }
  if (Object.keys(filled).length === 0) return breadcrumb;
  return { ...breadcrumb, params: { ...filled, ...breadcrumb.params } };
};

/**
 * Method to build the breadcrumb trail for a given path.
 * Each breadcrumb in the trail gets `params` filled in from the path, by name,
 * so `/users/{id}` gets `{ id: "1" }` for `/users/1/posts`. Params already set
 * on a breadcrumb take precedence. Use unique names in a definition path,
 * like `/users/{userId}/posts/{postId}`: of a name used twice, only the first
 * value is read.
 * Parents with `hidden` are left out, but their own parents are still
 * followed, so the trail goes on past them. The breadcrumb that matches
 * `currentPath` is kept even when hidden, so the trail ends with the current
 * page.
 * Stops if the parents form a loop, and returns the trail built so far.
 * @param currentPath The current path
 * @param definitions The list of breadcrumb definitions
 * @param trail Breadcrumbs to put after the trail. The array is not changed.
 * @returns Array of Breadcrumbs representing the trail
 */
export const buildBreadcrumbTrail = <TMeta>(
  currentPath: string,
  definitions: Breadcrumb<TMeta>[],
  trail: Breadcrumb<TMeta>[] = [],
): Breadcrumb<TMeta>[] => {
  const result: Breadcrumb<TMeta>[] = [];
  const visited = new Set<Breadcrumb<TMeta>>();

  let current = matchBreadcrumbByPath(currentPath, definitions);
  const pathParams = current ? readPathParams(currentPath, current.path) : {};
  while (current && !visited.has(current)) {
    visited.add(current);
    // The matched breadcrumb is the current page, so it is kept when hidden
    if (!current.hidden || result.length === 0) {
      result.unshift(fillParams(current, pathParams));
    }
    current = current.parent
      ? findParent(current.parent, definitions)
      : undefined;
  }

  return [...result, ...trail];
};

/**
 * Method to replace path parameters with actual values.
 * Every `{name}` in the path is replaced with `params[name]`, so a name used
 * twice gets the same value twice. Names without a value are left as they are.
 * @param path The path with parameters
 * @param params The parameters to replace, by name
 * @returns The path with parameters replaced
 */
export const replacePathParams = (
  path: string,
  params?: Record<string, string>,
): string => {
  if (!params) return path;

  return path.replace(/\{([^/}]+)\}/g, (token, name: string) =>
    Object.hasOwn(params, name) ? (params[name] ?? token) : token,
  );
};

/**
 * Method to remove a base path from the start of a path, for apps served
 * under a subpath. `/app/users` with base path `/app` gives `/users`, and
 * `/app` gives `/`. The base path only matches whole segments.
 * @param path The path, with the base path
 * @param basePath The base path, like `/app`. `""` and `/` change nothing.
 * @returns The path without the base path, or undefined if the path is not
 * under the base path
 */
export const stripBasePath = (
  path: string,
  basePath: string,
): string | undefined => {
  const base = trimTrailingSlash(basePath);
  if (base === "" || base === "/") return path;
  if (path === base) return "/";
  if (!path.startsWith(`${base}/`)) return undefined;
  return path.slice(base.length);
};
