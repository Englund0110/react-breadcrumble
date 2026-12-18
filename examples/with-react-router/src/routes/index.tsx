import { Link } from 'react-router-dom';

export default function Index() {
  return (
    <div className="card">
      <h1>react-breadcrumble with React Router</h1>
      <p>
        This is an example of how to use react-breadcrumble with React Router.
      </p>
      <p>
        Click <Link to="/users">here</Link> to see a list of all users.
      </p>
    </div>
  );
}
