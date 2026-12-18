import { users } from '../data/users';
import { useEffect } from 'react';
import { useBreadcrumbs } from 'react-breadcrumble';
import {
  useParams,
  Link,
  generatePath,
  Outlet,
  useMatch,
} from 'react-router-dom';

export default function User() {
  const { userId } = useParams();
  const { updateBreadcrumb, resetBreadcrumb } = useBreadcrumbs();

  const user = users.find((u) => u.id === userId);

  useEffect(() => {
    updateBreadcrumb('/users/{id}', user?.name ?? '', [
      { key: 'id', value: user?.id ?? '' },
    ]);

    return () => {
      resetBreadcrumb('/users/{id}');
    };
  }, [user, updateBreadcrumb, resetBreadcrumb]);

  const isResume = useMatch('/users/:userId/resume');

  return (
    <div className="card">
      <h1>{user?.name}</h1>
      {!isResume && (
        <>
          <p>{user?.description}</p>
          <Link
            to={generatePath('/users/:userId/resume', {
              userId: user?.id ?? '',
            })}
          >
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
