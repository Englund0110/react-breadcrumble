import { Link, useRouterState } from '@tanstack/react-router';
import { replacePathParams, useBreadcrumbs } from 'react-breadcrumble';

export const Breadcrumbs = () => {
  const router = useRouterState();
  const { getBreadcrumbTrail } = useBreadcrumbs();

  const trail = getBreadcrumbTrail(router.location.pathname);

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
