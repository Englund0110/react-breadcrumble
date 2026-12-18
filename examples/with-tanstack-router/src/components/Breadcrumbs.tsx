import { Link, useLocation } from "@tanstack/react-router";
import { replacePathParams, useBreadcrumbTrail } from "react-breadcrumble";

export const Breadcrumbs = () => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const trail = useBreadcrumbTrail(pathname);

  return (
    <ul className="breadcrumb">
      {trail.map((breadcrumb, index) => {
        const label =
          typeof breadcrumb.label === "function"
            ? breadcrumb.label(breadcrumb.params ?? {})
            : breadcrumb.label;

        return (
          <li key={breadcrumb.path}>
            {index === trail.length - 1 ? (
              label
            ) : (
              <Link to={replacePathParams(breadcrumb.path, breadcrumb.params)}>
                {label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
};
