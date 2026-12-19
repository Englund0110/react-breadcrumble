import type { Breadcrumb } from "../src/types";

export const definitions: Breadcrumb[] = [
  { path: "/", label: "Home" },
  { path: "/users", label: "Users", parent: "/" },
  { path: "/users/{id}", label: "User", parent: "/users" },
  { path: "/users/{id}/posts", label: "Posts", parent: "/users/{id}" },
  {
    path: "/users/{id}/posts/{id}",
    label: "Post",
    parent: "/users/{id}/posts",
  },
  {
    path: "/users/{id}/posts/{id}/*",
    label: "Post section",
    parent: "/users/{id}/posts/{id}",
  },
  {
    path: "/users/{id}/posts/{id}/*/comments",
    label: "Comments",
    parent: "/users/{id}/posts/{id}/*",
  },
  {
    path: "/users/{id}/posts/{id}/*/likes/*",
    label: "Likes",
    parent: "/users/{id}/posts/{id}/*",
  },
  { path: "/about", label: "About" },
];

export const paths = (trail: readonly Breadcrumb[]) => trail.map((b) => b.path);
