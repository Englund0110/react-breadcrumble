import { useState } from "react";
import { useBreadcrumb, type Breadcrumb } from "react-breadcrumble";
import { Demo, DemoLink, useDemoLocation } from "./Demo";

// Each demo is a component without props, so Astro can render it as an
// island: function labels can't be passed from a page as props.

const basic: Breadcrumb[] = [
  { label: "Home", path: "/" },
  { label: "About", path: "/about", parent: "/" },
  { label: "Users", path: "/users", parent: "/" },
  { label: "User", path: "/users/{id}", parent: "/users" },
  { label: "Resume", path: "/users/{id}/resume", parent: "/users/{id}" },
];

export const BasicDemo = () => (
  <Demo
    breadcrumbs={basic}
    paths={["/users/1/resume", "/users/1", "/users", "/about", "/"]}
  />
);

const params: Breadcrumb[] = [
  { label: "Users", path: "/users" },
  { label: ({ id }) => `User ${id}`, path: "/users/{id}", parent: "/users" },
  {
    label: ({ postId }) => `Post #${postId}`,
    path: "/users/{id}/posts/{postId}",
    parent: "/users/{id}",
  },
];

export const ParamsDemo = () => (
  <Demo
    breadcrumbs={params}
    paths={["/users/42/posts/7", "/users/42", "/users/7/posts/1", "/users"]}
  />
);

const wildcards: Breadcrumb[] = [
  { label: "Docs", path: "/docs" },
  { label: "Page", path: "/docs/*", parent: "/docs" },
  { label: "Intro", path: "/docs/intro", parent: "/docs" },
  { label: "Deep page", path: "/docs/**", parent: "/docs" },
];

export const WildcardDemo = () => (
  <Demo
    breadcrumbs={wildcards}
    paths={["/docs/intro", "/docs/setup", "/docs/a/b/c", "/docs"]}
  />
);

const hidden: Breadcrumb[] = [
  { label: "Home", path: "/" },
  { label: "Users", path: "/users", parent: "/", hidden: true },
  { label: "User", path: "/users/{id}", parent: "/users" },
];

export const HiddenDemo = () => (
  <Demo breadcrumbs={hidden} paths={["/users/1", "/users", "/"]} />
);

const icons: Breadcrumb<{ icon: string }>[] = [
  { label: "Home", path: "/", meta: { icon: "🏠" } },
  { label: "Settings", path: "/settings", parent: "/", meta: { icon: "⚙️" } },
  {
    label: "Profile",
    path: "/settings/profile",
    parent: "/settings",
    meta: { icon: "👤" },
  },
];

export const MetaDemo = () => (
  <Demo
    breadcrumbs={icons}
    paths={["/settings/profile", "/settings", "/"]}
    renderLabel={(breadcrumb, label) => (
      <>
        <span aria-hidden="true">{breadcrumb.meta?.icon}</span> {label}
      </>
    )}
  />
);

const users: Record<string, string> = { "1": "Jane Doe", "2": "John Smith" };

/** A user page that names its breadcrumb with `useBreadcrumb`. */
const UserPage = () => {
  const { pathname } = useDemoLocation();
  const id = /^\/users\/([^/]+)/.exec(pathname)?.[1];
  if (id === undefined) {
    return (
      <div className="demo-page">
        Open a user: <DemoLink to="/users/1">Jane</DemoLink>,{" "}
        <DemoLink to="/users/2">John</DemoLink>
      </div>
    );
  }
  return <UserDetails key={id} id={id} />;
};

const UserDetails = ({ id }: { id: string }) => {
  const [name, setName] = useState(users[id] ?? "");
  useBreadcrumb("/users/{id}", name);

  return (
    <div className="demo-page">
      <label>
        Name
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
    </div>
  );
};

export const DynamicLabelDemo = () => (
  <Demo breadcrumbs={basic} paths={["/users/1", "/users/2", "/users"]}>
    <UserPage />
  </Demo>
);
