import {
  createContext,
  useContext,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  BreadcrumbProvider,
  replacePathParams,
  useBreadcrumbTrail,
  type Breadcrumb,
} from "react-breadcrumble";
import "./Demo.css";

/** The current path of a demo, kept in memory in place of a router. */
const LocationContext = createContext<{
  pathname: string;
  navigate: (pathname: string) => void;
}>({ pathname: "/", navigate: () => undefined });

export const useDemoLocation = () => useContext(LocationContext);

/** A link that changes the demo's path, like a router's `Link`. */
export const DemoLink = ({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) => {
  const { navigate } = useDemoLocation();
  const onClick = (event: MouseEvent) => {
    event.preventDefault();
    navigate(to);
  };
  return (
    <a href={to} onClick={onClick}>
      {children}
    </a>
  );
};

/** The trail for the demo's path, rendered like the README's `Breadcrumbs`. */
export const DemoBreadcrumbs = <TMeta,>({
  renderLabel,
}: {
  renderLabel?:
    | ((breadcrumb: Breadcrumb<TMeta>, label: ReactNode) => ReactNode)
    | undefined;
}) => {
  const { pathname } = useDemoLocation();
  const trail = useBreadcrumbTrail<TMeta>(pathname);

  return (
    <nav aria-label="Breadcrumb">
      <ol className="demo-trail">
        {trail.map((breadcrumb, index) => {
          const text =
            typeof breadcrumb.label === "function"
              ? breadcrumb.label(breadcrumb.params ?? {})
              : breadcrumb.label;
          const label = renderLabel ? renderLabel(breadcrumb, text) : text;

          return (
            <li key={breadcrumb.path}>
              {index === trail.length - 1 ? (
                <span aria-current="page">{label}</span>
              ) : (
                <DemoLink
                  to={replacePathParams(breadcrumb.path, breadcrumb.params)}
                >
                  {label}
                </DemoLink>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

interface DemoProps<TMeta> {
  breadcrumbs: Breadcrumb<TMeta>[];
  /** Paths to offer as buttons. The first one is where the demo starts. */
  paths: string[];
  /** Rendered under the trail, for demos with a page of their own. */
  children?: ReactNode;
  renderLabel?: (breadcrumb: Breadcrumb<TMeta>, label: ReactNode) => ReactNode;
}

/**
 * A live demo with a `BreadcrumbProvider` with the given definitions, an address
 * bar, buttons to go to each path, and the trail for the current path.
 */
export const Demo = <TMeta,>({
  breadcrumbs,
  paths,
  children,
  renderLabel,
}: DemoProps<TMeta>) => {
  const [pathname, navigate] = useState(paths[0] ?? "/");

  return (
    <LocationContext.Provider value={{ pathname, navigate }}>
      <BreadcrumbProvider breadcrumbs={breadcrumbs}>
        <div className="demo not-content">
          <div className="demo-address" aria-label="Current path">
            {pathname}
          </div>
          <div className="demo-paths">
            {paths.map((path) => (
              <button
                key={path}
                type="button"
                aria-pressed={path === pathname}
                onClick={() => navigate(path)}
              >
                {path}
              </button>
            ))}
          </div>
          <DemoBreadcrumbs renderLabel={renderLabel} />
          {children}
        </div>
      </BreadcrumbProvider>
    </LocationContext.Provider>
  );
};
