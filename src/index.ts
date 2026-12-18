export {
  type Breadcrumb,
  type BreadcrumbContextType,
  type BreadcrumbLabel,
  type BreadcrumbProviderProps,
} from "./types";
export { BreadcrumbProvider, BreadcrumbContext } from "./BreadcrumbContext";
export { useBreadcrumb, useBreadcrumbs, useBreadcrumbTrail } from "./hooks";
export {
  BreadcrumbJsonLd,
  type BreadcrumbJsonLdProps,
} from "./BreadcrumbJsonLd";
export {
  buildBreadcrumbJsonLd,
  type BreadcrumbJsonLdOptions,
  type BreadcrumbListItemJsonLd,
  type BreadcrumbListJsonLd,
} from "./jsonLd";
export {
  matchBreadcrumbByPath,
  buildBreadcrumbTrail,
  replacePathParams,
  stripBasePath,
} from "./utils";
