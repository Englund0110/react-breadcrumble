import { createLazyFileRoute, Link } from '@tanstack/react-router';

export const Route = createLazyFileRoute('/')({
  component: Index,
});

function Index() {
  return (
    <div className="card">
      <h1>react-breadcrumble with Tanstack Router</h1>
      <p>
        This is an example of how to use react-breadcrumble with TanStack
        Router.
      </p>
      <p>
        Click <Link to="/users">here</Link> to see a list of all users.
      </p>
    </div>
  );
}
