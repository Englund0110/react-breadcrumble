import { Outlet } from "react-router-dom";
import { Navbar } from "../components/Navbar.tsx";
import { Breadcrumbs } from "../components/Breadcrumbs.tsx";

export default function Root() {
  return (
    <>
      <div className="content">
        <Navbar />
        <Breadcrumbs />
        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </>
  );
}
