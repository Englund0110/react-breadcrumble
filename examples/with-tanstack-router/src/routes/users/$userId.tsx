import {
  createFileRoute,
  Link,
  Outlet,
  useMatchRoute,
} from "@tanstack/react-router";
import { useBreadcrumb } from "react-breadcrumble";
import { users } from "../../data/users";

export const Route = createFileRoute("/users/$userId")({
  loader: async ({ params }) => {
    return users.find((u) => u.id === params.userId);
  },
  component: RouteComponent,
});

function RouteComponent() {
  const matchRoute = useMatchRoute();
  const user = Route.useLoaderData();

  const isResume = matchRoute({ to: "/users/$userId/resume" });

  // Show the user's name in place of "User" while this page is open.
  useBreadcrumb("/users/{userId}", user?.name ?? "Unknown user");

  return (
    <div className="card">
      <h1>{user?.name}</h1>
      {!isResume && (
        <>
          <p>{user?.description}</p>
          <Link to="/users/$userId/resume" params={{ userId: user?.id ?? "" }}>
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
