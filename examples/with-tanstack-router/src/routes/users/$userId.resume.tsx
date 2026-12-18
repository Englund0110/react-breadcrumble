import { createFileRoute, Link } from "@tanstack/react-router";
import { users } from "../../data/users";

export const Route = createFileRoute("/users/$userId/resume")({
  loader: async ({ params }) => {
    return users.find((u) => u.id === params.userId);
  },
  component: RouteComponent,
});

function RouteComponent() {
  const user = Route.useLoaderData();

  return (
    <div>
      <ul>
        {user?.resume.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      <Link to="/users/$userId" params={{ userId: user?.id ?? "" }}>
        Go back
      </Link>
    </div>
  );
}
