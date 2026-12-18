import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type SetStateAction,
} from "react";
import {
  type Breadcrumb,
  type BreadcrumbContextType,
  type BreadcrumbLabel,
  type BreadcrumbProviderProps,
} from "./types";
import { buildBreadcrumbTrail, stripBasePath } from "./utils";

// Bundlers replace `process.env.NODE_ENV`, so it must stay one expression.
// Without a bundler, `process` is not defined in a browser.
declare const process: { env: { NODE_ENV?: string } };

const isDevelopment = () => {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
};

const noBreadcrumbs: Breadcrumb[] = [];

const sameParams = (
  a: Record<string, string> | undefined,
  b: Record<string, string> | undefined,
) =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((key) => a[key] === b[key]));

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

/**
 * Compares two `meta` values. Plain objects are compared one level deep, so a
 * `meta` object written inline is no change. Anything else by reference.
 */
const sameMeta = (a: unknown, b: unknown) => {
  if (a === b) return true;
  if (!isPlainObject(a) || !isPlainObject(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key])
  );
};

/** Compares two lists of definitions by content, so a new equal list is no change. */
const sameDefinitions = (a: Breadcrumb[], b: Breadcrumb[]) =>
  a === b ||
  (a.length === b.length &&
    a.every((x, i) => {
      const y = b[i];
      return (
        y !== undefined &&
        x.path === y.path &&
        x.label === y.label &&
        x.parent === y.parent &&
        sameMeta(x.meta, y.meta) &&
        x.hidden === y.hidden &&
        sameParams(x.params, y.params)
      );
    }));

type BreadcrumbUpdate = Pick<Breadcrumb, "label" | "params">;

interface BreadcrumbState {
  /** The definitions passed in, used to reset and to follow prop changes. */
  definitions: Breadcrumb[];
  breadcrumbs: Breadcrumb[];
  /** Changes made with `updateBreadcrumb`, by path, until `resetBreadcrumb`. */
  updates: ReadonlyMap<string, BreadcrumbUpdate>;
}

/**
 * Applies a new list of definitions. A breadcrumb changed with
 * `updateBreadcrumb` keeps its label and params until it is reset, also when
 * its path is removed from the list and added back. All other breadcrumbs
 * come from the new list.
 */
const syncDefinitions = (
  state: BreadcrumbState,
  definitions: Breadcrumb[],
): BreadcrumbState => ({
  ...state,
  definitions,
  breadcrumbs: definitions.map((definition) => {
    const update = state.updates.get(definition.path);
    return update
      ? { ...definition, label: update.label, params: update.params }
      : definition;
  }),
});

export const BreadcrumbContext = createContext<
  BreadcrumbContextType | undefined
>(undefined);

export const BreadcrumbProvider = <TMeta,>({
  children,
  breadcrumbs: definitionsProp,
  basePath = "",
}: BreadcrumbProviderProps<TMeta>) => {
  // `meta` is only passed along, so the state can hold it as `unknown`
  const definitions: Breadcrumb[] = definitionsProp ?? noBreadcrumbs;
  const [state, setState] = useState<BreadcrumbState>(() => ({
    definitions,
    breadcrumbs: definitions,
    updates: new Map(),
  }));

  // Follow changes to the breadcrumbs prop, adjusting state during render
  if (!sameDefinitions(state.definitions, definitions)) {
    // The updater form keeps updates that React applies after this render
    setState((prev) => syncDefinitions(prev, definitions));
  }

  /**
   * Method to replace all breadcrumbs. They are replaced again when the
   * breadcrumbs prop changes, with the changes from `updateBreadcrumb` applied.
   * A change whose label or params the new list replaces is dropped.
   */
  const setBreadcrumbs = useCallback((action: SetStateAction<Breadcrumb[]>) => {
    setState((prev) => {
      const breadcrumbs =
        typeof action === "function" ? action(prev.breadcrumbs) : action;
      const updates = new Map(prev.updates);
      for (const [path, update] of prev.updates) {
        const breadcrumb = breadcrumbs.find((b) => b.path === path);
        if (
          breadcrumb &&
          (breadcrumb.label !== update.label ||
            !sameParams(breadcrumb.params, update.params))
        ) {
          updates.delete(path);
        }
      }
      return { ...prev, breadcrumbs, updates };
    });
  }, []);

  /**
   * Method to update a breadcrumb's label and parameters.
   */
  const updateBreadcrumb = useCallback(
    (
      path: string,
      newLabel: BreadcrumbLabel,
      params?: Record<string, string> | undefined,
    ) => {
      setState((prev) => {
        // Kept for a missing path too, so it applies once the path is added
        if (isDevelopment() && !prev.breadcrumbs.some((b) => b.path === path)) {
          console.warn(
            `react-breadcrumble: no breadcrumb has the path "${path}" passed to updateBreadcrumb. The label applies once a breadcrumb with that path is added.`,
          );
        }
        return {
          ...prev,
          breadcrumbs: prev.breadcrumbs.map((b): Breadcrumb =>
            b.path === path ? { ...b, label: newLabel, params } : b,
          ),
          updates: new Map(prev.updates).set(path, { label: newLabel, params }),
        };
      });
    },
    [],
  );

  /**
   * Method to reset a breadcrumb to its definition in the breadcrumbs prop.
   */
  const resetBreadcrumb = useCallback((path: string) => {
    setState((prev) => {
      const definition = prev.definitions.find((b) => b.path === path);
      if (!definition && !prev.updates.has(path)) return prev;
      const updates = new Map(prev.updates);
      updates.delete(path);
      if (!definition) return { ...prev, updates };
      return {
        ...prev,
        breadcrumbs: prev.breadcrumbs.map((b) =>
          b.path === path ? definition : b,
        ),
        updates,
      };
    });
  }, []);

  const { breadcrumbs } = state;

  /**
   * Method to get the breadcrumb trail for a given path.
   * The base path is removed first. A path outside it gives an empty trail.
   */
  const getBreadcrumbTrail = useCallback(
    (currentPath: string) => {
      const path = stripBasePath(currentPath, basePath);
      return path === undefined ? [] : buildBreadcrumbTrail(path, breadcrumbs);
    },
    [breadcrumbs, basePath],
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
