import { replacePathParams, useBreadcrumbs } from "react-breadcrumble";
import { Link, useLocation } from "react-router-dom";

export const Breadcrumbs = () => {
  const location = useLocation();
  const { getBreadcrumbTrail } = useBreadcrumbs();

  const trail = getBreadcrumbTrail(location.pathname);

  return (
    <ul className="breadcrumb">
      {trail.map((breadcrumb, index) => (
        <li key={index}>
          {trail.length === index + 1 ? (
            breadcrumb.label
          ) : (
            <Link to={replacePathParams(breadcrumb.path, breadcrumb.params)}>
              {breadcrumb.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
};
