import { users } from "../data/users";
import { Link } from "react-router-dom";

export default function Users() {
  return (
    <div className="card">
      <h1>Users</h1>
      <p>Choose a user below:</p>
      {users?.map((u) => {
        return (
          <div key={u.id}>
            <Link to={u.id}>{u.name}</Link>
          </div>
        );
      })}
    </div>
  );
}
