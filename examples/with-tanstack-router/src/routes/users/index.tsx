import { createFileRoute, Link } from "@tanstack/react-router";
import { users } from "../../data/users.ts";

export const Route = createFileRoute("/users/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="card">
      <h1>Users</h1>
      <p>Choose a user below:</p>
      {users?.map((u) => {
        return (
          <div key={u.id}>
            <Link to="/users/$userId" params={{ userId: u.id }}>
              {u.name}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
