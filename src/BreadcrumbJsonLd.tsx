import { useMemo } from "react";
import { useBreadcrumbs, useBreadcrumbTrail } from "./hooks";
import { buildBreadcrumbJsonLd, type BreadcrumbJsonLdOptions } from "./jsonLd";
import { stripBasePath } from "./utils";

/**
 * Props for the BreadcrumbJsonLd component.
 * @typeParam TMeta Type of the breadcrumbs' `meta`.
 */
export interface BreadcrumbJsonLdProps<TMeta = unknown> extends Omit<
  BreadcrumbJsonLdOptions<TMeta>,
  "basePath" | "currentPath"
> {
  /** The current path, like `/users/1`, as passed to `useBreadcrumbTrail`. */
  pathname: string;
}

// Characters that could end the script element or break it in older parsers
const UNSAFE_CHARACTERS: Record<string, string> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

/** Serializes JSON for a script element, so a label can't close it. */
const toScriptJson = (value: unknown): string =>
  JSON.stringify(value).replace(
    /[<>&\u2028\u2029]/g,
    (character) => UNSAFE_CHARACTERS[character] ?? character,
  );

/**
 * Renders the trail for a path as a `schema.org/BreadcrumbList` in a
 * `<script type="application/ld+json">` element, for search engines. The
 * provider's `basePath` is added to the URLs. Renders nothing for an empty
 * trail. Must be used within a BreadcrumbProvider.
 * @typeParam TMeta Type of the breadcrumbs' `meta`. It is not checked, so it
 * must match the `meta` of the breadcrumbs passed to `BreadcrumbProvider`.
 */
export const BreadcrumbJsonLd = <TMeta,>({
  pathname,
  origin,
  getName,
}: BreadcrumbJsonLdProps<TMeta>) => {
  const { basePath } = useBreadcrumbs<TMeta>();
  const trail = useBreadcrumbTrail<TMeta>(pathname);
  const json = useMemo(() => {
    const jsonLd = buildBreadcrumbJsonLd(trail, {
      origin,
      basePath,
      currentPath: stripBasePath(pathname, basePath ?? ""),
      getName,
    });
    return jsonLd.itemListElement.length === 0
      ? undefined
      : toScriptJson(jsonLd);
  }, [trail, origin, basePath, pathname, getName]);

  if (json === undefined) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
};
