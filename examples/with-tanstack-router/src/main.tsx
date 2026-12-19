import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

// Import the generated route tree
import { routeTree } from "./routeTree.gen";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { BreadcrumbProvider, type Breadcrumb } from "react-breadcrumble";

// Create a new router instance
const router = createRouter({ routeTree });

// Register the router instance for type safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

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
