import { type Breadcrumb } from "./types";

// Matches the pattern tokens in a definition path: `{param}` and `*`.
const PATTERN_TOKEN = /(\{[^/}]+\}|\*)/;

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const regexCache = new Map<string, RegExp>();

/**
 * Turns a definition path into a regex. Only `{param}` and `*` are patterns,
 * each matching one segment. Everything else matches literally.
 */
const toRegExp = (definitionPath: string): RegExp => {
  let regex = regexCache.get(definitionPath);
  if (!regex) {
    const source = definitionPath
      .split(PATTERN_TOKEN)
      .map((part, index) =>
        // split() with a capture group puts the tokens at odd indexes
        index % 2 === 1 ? "([^/]+)" : escapeRegExp(part),
      )
      .join("");
    regex = new RegExp(`^${source}$`);
    regexCache.set(definitionPath, regex);
  }
  return regex;
};

/**
 * Ranks each segment of a definition path: static (2) beats `{param}` (1),
 * which beats `*` (0).
 */
const segmentRanks = (definitionPath: string): number[] =>
  definitionPath.split("/").map((segment) => {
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
 * If several definitions match, the most specific one wins: static segments
 * beat `{param}` segments, which beat `*`. On a tie, the first one in the list wins.
 * @param path The path to match
 * @param definitions The list of breadcrumb definitions
 * @returns The matched Breadcrumb or undefined
 */
export const matchBreadcrumbByPath = (
  path: string,
  definitions: Breadcrumb[],
): Breadcrumb | undefined => {
  let best: Breadcrumb | undefined;
  for (const breadcrumb of definitions) {
    if (!toRegExp(breadcrumb.path).test(path)) continue;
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
const findParent = (
  parent: string,
  definitions: Breadcrumb[],
): Breadcrumb | undefined =>
  definitions.find((breadcrumb) => breadcrumb.path === parent) ??
  matchBreadcrumbByPath(parent, definitions);

/**
 * Method to build the breadcrumb trail for a given path.
 * Stops if the parents form a loop, and returns the trail built so far.
 * @param currentPath The current path
 * @param definitions The list of breadcrumb definitions
 * @param trail Breadcrumbs to put after the trail. The array is not changed.
 * @returns Array of Breadcrumbs representing the trail
 */
export const buildBreadcrumbTrail = (
  currentPath: string,
  definitions: Breadcrumb[],
  trail: Breadcrumb[] = [],
): Breadcrumb[] => {
  const result: Breadcrumb[] = [];
  const visited = new Set<Breadcrumb>();

  let current = matchBreadcrumbByPath(currentPath, definitions);
  while (current && !visited.has(current)) {
    visited.add(current);
    result.unshift(current);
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
