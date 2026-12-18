import { users } from "../data/users";
import { generatePath, Link, useParams } from "react-router";

export default function Resume() {
  const { userId } = useParams();
  const user = users.find((u) => u.id === userId);

  return (
    <div>
      <ul>
        {user?.resume.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <Link
        to={generatePath("/users/:userId", {
          userId: user?.id ?? "",
        })}
      >
        Go back
      </Link>
    </div>
  );
}
