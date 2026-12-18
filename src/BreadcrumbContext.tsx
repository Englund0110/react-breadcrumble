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
        sameParams(x.params, y.params)
      );
    }));

interface BreadcrumbState {
  /** The definitions passed in, used to reset and to follow prop changes. */
  definitions: Breadcrumb[];
  breadcrumbs: Breadcrumb[];
  /** Paths changed with `updateBreadcrumb` since the last `setBreadcrumbs`. */
  updated: ReadonlySet<string>;
}

/**
 * Applies a new list of definitions. A breadcrumb changed with
 * `updateBreadcrumb` keeps its label and params if its path is still in the
 * new list. All other breadcrumbs come from the new list.
 */
const syncDefinitions = (
  state: BreadcrumbState,
  definitions: Breadcrumb[],
): BreadcrumbState => {
  const updated = new Set<string>();
  const breadcrumbs = definitions.map((definition) => {
    const current = state.updated.has(definition.path)
      ? state.breadcrumbs.find((b) => b.path === definition.path)
      : undefined;
    if (!current) return definition;
    updated.add(definition.path);
    return { ...definition, label: current.label, params: current.params };
  });
  return { definitions, breadcrumbs, updated };
};

export const BreadcrumbContext = createContext<
  BreadcrumbContextType | undefined
>(undefined);

export const BreadcrumbProvider = ({
  children,
  breadcrumbs: definitions = noBreadcrumbs,
  basePath = "",
}: BreadcrumbProviderProps) => {
  const [state, setState] = useState<BreadcrumbState>(() => ({
    definitions,
    breadcrumbs: definitions,
    updated: new Set(),
  }));

  // Follow changes to the breadcrumbs prop, adjusting state during render
  if (!sameDefinitions(state.definitions, definitions)) {
    setState(syncDefinitions(state, definitions));
  }

  /**
   * Method to replace all breadcrumbs. They are replaced again when the
   * breadcrumbs prop changes.
   */
  const setBreadcrumbs = useCallback((action: SetStateAction<Breadcrumb[]>) => {
    setState((prev) => ({
      ...prev,
      breadcrumbs:
        typeof action === "function" ? action(prev.breadcrumbs) : action,
      updated: new Set(),
    }));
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
        if (!prev.breadcrumbs.some((b) => b.path === path)) {
          if (isDevelopment()) {
            console.warn(
              `react-breadcrumble: updateBreadcrumb("${path}") changed nothing, because no breadcrumb has that path.`,
            );
          }
          return prev;
        }
        return {
          ...prev,
          breadcrumbs: prev.breadcrumbs.map((b): Breadcrumb =>
            b.path === path ? { ...b, label: newLabel, params } : b,
          ),
          updated: new Set(prev.updated).add(path),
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
      if (!definition) return prev;
      const updated = new Set(prev.updated);
      updated.delete(path);
      return {
        ...prev,
        breadcrumbs: prev.breadcrumbs.map((b) =>
          b.path === path ? definition : b,
        ),
        updated,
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
