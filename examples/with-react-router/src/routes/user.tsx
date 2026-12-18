import { users } from "../data/users";
import { useBreadcrumb } from "react-breadcrumble";
import { useParams, Link, generatePath, Outlet, useMatch } from "react-router";

export default function User() {
  const { userId } = useParams();
  const user = users.find((u) => u.id === userId);

  // Show the user's name in place of "User" while this page is open.
  useBreadcrumb("/users/{userId}", user?.name ?? "Unknown user");

  const isResume = useMatch("/users/:userId/resume");

  return (
    <div className="card">
      <h1>{user?.name}</h1>
      {!isResume && (
        <>
          <p>{user?.description}</p>
          <Link
            to={generatePath("/users/:userId/resume", {
              userId: user?.id ?? "",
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
