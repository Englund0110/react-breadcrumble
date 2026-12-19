import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Root from "./routes/root";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { BreadcrumbProvider, type Breadcrumb } from "react-breadcrumble";
import Users from "./routes/users";
import User from "./routes/user";
import About from "./routes/about";
import Resume from "./routes/resume";
import Index from "./routes";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    children: [
      {
        path: "/",
        element: <Index />,
      },
      {
        path: "users",
        element: <Users />,
      },
      {
        path: "users/:userId",
        element: <User />,
        children: [{ path: "resume", element: <Resume /> }],
      },
      {
        path: "about",
        element: <About />,
      },
    ],
  },
]);

// Params like {userId} are read from the URL, so the trail links to /users/1.
const breadcrumbs: Breadcrumb[] = [
  { label: "Home", path: "/" },
  { label: "About", path: "/about", parent: "/" },
  { label: "Users", path: "/users", parent: "/" },
  { label: "User", path: "/users/{userId}", parent: "/users" },
  {
    label: "Resume",
    path: "/users/{userId}/resume",
    parent: "/users/{userId}",
  },
];

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BreadcrumbProvider breadcrumbs={breadcrumbs}>
      <RouterProvider router={router} />
    </BreadcrumbProvider>
  </StrictMode>,
);
