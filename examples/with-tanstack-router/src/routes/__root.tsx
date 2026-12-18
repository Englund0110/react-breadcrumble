import { createRootRoute, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { Navbar } from "../components/Navbar.tsx";
import { Breadcrumbs } from "../components/Breadcrumbs.tsx";

export const Route = createRootRoute({
  component: Root,
});

function Root() {
  return (
    <>
      <div className="content">
        <Navbar />
        <Breadcrumbs />
        <div className="page-content">
          <Outlet />
        </div>
      </div>
      <TanStackRouterDevtools />
    </>
  );
}
