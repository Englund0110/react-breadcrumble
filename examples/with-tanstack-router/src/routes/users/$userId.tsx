import {
  createFileRoute,
  Link,
  Outlet,
  useMatchRoute,
} from '@tanstack/react-router';
import { useEffect } from 'react';
import { useBreadcrumbs } from 'react-breadcrumble';
import { users } from '../../data/users';

export const Route = createFileRoute('/users/$userId')({
  loader: async ({ params }) => {
    return users.find((u) => u.id === params.userId);
  },
  component: RouteComponent,
});

function RouteComponent() {
  const { updateBreadcrumb, resetBreadcrumb } = useBreadcrumbs();
  const matchRoute = useMatchRoute();
  const user = Route.useLoaderData();

  const isResume = matchRoute({ to: '/users/$userId/resume' });

  useEffect(() => {
    updateBreadcrumb('/users/{id}', user?.name ?? '', [
      { key: 'id', value: user?.id ?? '' },
    ]);

    return () => {
      resetBreadcrumb('/users/{id}');
    };
  }, [user, updateBreadcrumb, resetBreadcrumb]);

  return (
    <div className="card">
      <h1>{user?.name}</h1>
      {!isResume && (
        <>
          <p>{user?.description}</p>
          <Link to="/users/$userId/resume" params={{ userId: user?.id ?? '' }}>
            View resume
          </Link>
          <br />
          <br />
          <Link to="/users">Go back to list of users</Link>
        </>
      )}
      <Outlet />
    </div>
  );
}
