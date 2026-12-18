# react-breadcrumble

A flexible and easy-to-use library for managing breadcrumbs in React applications.

## Overview

`react-breadcrumble` is a React library that allows you to easily manage and display breadcrumbs in your application. The library provides a context-based approach to manage breadcrumbs, making it flexible and easy to integrate into your projects.

## Features

- **Context API**: Manage breadcrumbs using React's Context API.
- **Customizable**: Easily update breadcrumb labels dynamically.
- **Recursive Breadcrumb Trail**: Build breadcrumb trails based on a hierarchical structure.
- **TypeScript Support**: Fully typed with TypeScript for a robust development experience.

## Installation

`npm install react-breadcrumble`

## Examples

See the following StackBlitz examples for full implementation:

[With React Router v6.2](https://stackblitz.com/edit/vitejs-vite-grxaz2?file=src%2Fcomponents%2FBreadcrumbs.tsx)

[With TanStack/Router](https://stackblitz.com/edit/vitejs-vite-t4wgva?file=src%2Fcomponents%2FBreadcrumbs.tsx)

### Simple implementation

Wrap the application with BreadcrumbProvider and pass in the list of breadcrumb definitions.

```typescript
// main.tsx
const breadcrumbs = [
  { label: "Home", path: "/" },
  { label: "About", path: "/about", parent: "/" },
  { label: "Users", path: "/users", parent: "/" },
  { label: "User", path: "/users/{id}", parent: "/users" },
  { label: "Resume", path: "/users/{id}/resume", parent: "/users/{id}" },
];

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BreadcrumbProvider breadcrumbs={breadcrumbs}>
      <RouterProvider router={router} />
    </BreadcrumbProvider>
  </StrictMode>
);
```

Create a component that dynamically generates the breadcrumb trail based on the current route.

```typescript
// Breadcrumbs.tsx
import { Link, useRouterState } from "@tanstack/react-router";
import { replacePathParams, useBreadcrumbTrail } from "react-breadcrumble";

export const Breadcrumbs = () => {
  const router = useRouterState();
  const trail = useBreadcrumbTrail(router.location.pathname);

  return (
    <ul className="breadcrumb">
      {trail.map((breadcrumb, index) => {
        const label =
          typeof breadcrumb.label === "function"
            ? breadcrumb.label(breadcrumb.params ?? {})
            : breadcrumb.label;

        return (
          <li key={index}>
            {trail.length === index + 1 ? (
              label
            ) : (
              <Link to={replacePathParams(breadcrumb.path, breadcrumb.params)}>
                {label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
};
```

`useBreadcrumbTrail` returns the trail for a path. It is memoized, and built again only when the path, the breadcrumbs or the provider's `basePath` change. Until then the same array is returned, so it is readonly. Copy it before changing it, for example with `trail.slice()`. To get a trail outside rendering, like in an event handler, use `getBreadcrumbTrail` from `useBreadcrumbs`. It builds the trail on each call.

Each breadcrumb in the trail gets `params` filled in from the current path. For `/users/123/posts`, the `/users/{id}` breadcrumb gets `{ id: "123" }`, so `replacePathParams` gives `/users/123`. Values are taken from the path as they are, without decoding.

Params are filled in by name, so use a name only once in a definition path: `/users/{userId}/posts/{postId}`, not `/users/{id}/posts/{id}`. Of a name used twice, only the first value is read.

### Path patterns

| Pattern   | Matches                    | Example                                          |
| --------- | -------------------------- | ------------------------------------------------ |
| `{param}` | One segment, read as param | `/users/{id}` matches `/users/1`                 |
| `*`       | One segment                | `/docs/*` matches `/docs/intro`                  |
| `**`      | One or more segments       | `/docs/**` matches `/docs/intro` and `/docs/a/b` |

Trailing slashes are ignored, so `/users/` matches `/users`. If several definitions match, the most specific one wins: a static segment beats `{param}`, which beats `*`, which beats `**`.

### Base path

For an app served under a subpath, pass `basePath` to the provider. It is removed from the path before matching, so the definitions are written without it. A path outside the base path gives an empty trail.

```typescript
<BreadcrumbProvider breadcrumbs={breadcrumbs} basePath="/app">
```

`getBreadcrumbTrail("/app/users/1")` then matches `/users/{id}`. The paths in the trail don't include the base path. Routers like React Router and TanStack Router add it to links themselves, given the same base path. Without the provider, use `stripBasePath(path, "/app")`.

The path you pass must include the base path. A router's own location leaves it out: with the base path `/app`, React Router's `useLocation().pathname` and TanStack Router's `location.pathname` give `/users/1` for `/app/users/1`. That path is outside the base path, so the trail is empty. Add the base path back before you pass it:

```typescript
const { pathname } = useLocation(); // "/users/1"
const trail = useBreadcrumbTrail(`/app${pathname}`);
```

Or leave `basePath` off the provider and pass the router's path as it is. Links from `renderLink` still get the base path from the router, but the plain `<a>` links of `Breadcrumbs` and the URLs of `BreadcrumbJsonLd` don't.

### Changing the definitions

The provider follows changes to the `breadcrumbs` prop. When a new list is passed, the breadcrumbs come from the new list, and breadcrumbs set with `setBreadcrumbs` are replaced.

A breadcrumb changed with `updateBreadcrumb` keeps its label and params until `resetBreadcrumb` is called for its path. `useBreadcrumb` calls it on unmount, so its label stays while the component is mounted. If the path is removed from the list and added back, the breadcrumb gets the changed label and params again. If `setBreadcrumbs` gives the path another label or params, the change is dropped.

The provider compares the list by content: path, label, parent, params, `meta` and `hidden`. A new list with the same contents, like one written inline, changes nothing. A `meta` object is compared one level deep, so `meta: { icon: "users" }` written inline is fine. A function label, or a value inside `meta` such as an element, is new on each render and is compared by reference, so define such a list outside the component, or wrap it in `useMemo`.

### Function labels

A label can be a function of the breadcrumb's params. It returns a `ReactNode`, so it can return a string or an element:

```typescript
const breadcrumbs: Breadcrumb[] = [
  { label: "Users", path: "/users" },
  { label: ({ id }) => `User ${id}`, path: "/users/{id}", parent: "/users" },
];
```

The trail keeps the function in `label`. Call it with `breadcrumb.params` when rendering, as the `Breadcrumbs` component above does. For `/users/123`, the label above gives `User 123`.

### Metadata

`meta` holds data of your own, like an icon or an i18n key. The library passes it along to the trail and doesn't read it. Give its type as the type parameter of `Breadcrumb`, `useBreadcrumbs` and `useBreadcrumbTrail`:

```typescript
interface Meta {
  icon: string;
}

const breadcrumbs: Breadcrumb<Meta>[] = [
  { label: "Users", path: "/users", meta: { icon: "users" } },
];

const trail = useBreadcrumbTrail<Meta>(pathname);
```

`useBreadcrumbTrail<Meta>()` and `useBreadcrumbs<Meta>()` don't check the type, so it must match the `meta` of the breadcrumbs passed to the provider.

The provider compares `meta` one level deep. A string like the icon name above can be written inline. A value that is new on each render, like an element (`icon: <UsersIcon />`), an array or a nested object, makes the list look changed on every render, so the provider replaces breadcrumbs set with `setBreadcrumbs` each time. Define such a list outside the component, or wrap it in `useMemo`:

```typescript
const breadcrumbs = useMemo<Breadcrumb<{ icon: ReactNode }>[]>(
  () => [{ label: "Users", path: "/users", meta: { icon: <UsersIcon /> } }],
  [],
);
```

### Hidden breadcrumbs

A breadcrumb with `hidden: true` is left out of the trail of its children, but it still links them to its parent. With the list below, `/users/1` gives the trail Home › User:

```typescript
const breadcrumbs: Breadcrumb[] = [
  { label: "Home", path: "/" },
  { label: "Users", path: "/users", parent: "/", hidden: true },
  { label: "User", path: "/users/{id}", parent: "/users" },
];
```

On its own path, a hidden breadcrumb is still the last item of the trail, so the last item is always the current page: `/users` gives Home › Users.

### Breadcrumbs component

`Breadcrumbs` renders the trail for a path without styles, with the markup screen readers expect: a `<nav aria-label="Breadcrumb">` with an ordered list. The current page is the last item, as text with `aria-current="page"`. The other items are links.

```typescript
import { Link, useRouterState } from "@tanstack/react-router";
import { Breadcrumbs } from "react-breadcrumble";

export const AppBreadcrumbs = () => {
  const router = useRouterState();

  return (
    <Breadcrumbs
      pathname={router.location.pathname}
      renderLink={({ href, children }) => (
        // exact, so TanStack doesn't mark the parents aria-current="page"
        <Link to={href} activeOptions={{ exact: true }}>
          {children}
        </Link>
      )}
    />
  );
};
```

For `/users/1`, it renders:

```html
<nav aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Home</a></li>
    <li><span aria-hidden="true">/</span><a href="/users">Users</a></li>
    <li>
      <span aria-hidden="true">/</span><span aria-current="page">Jane</span>
    </li>
  </ol>
</nav>
```

`renderLink` gets the `href`, the label as `children` and the `breadcrumb`, so it works with any router. The `href` doesn't include the provider's `basePath`, as routers add it themselves. With a `basePath`, pass a `pathname` that includes it, as described under [Base path](#base-path). Router links that mark themselves active, like TanStack Router's `Link` or React Router's `NavLink`, also mark the parents active by default, so screen readers announce more than one current page. Make them match the path exactly: `activeOptions={{ exact: true }}` on `Link`, `end` on `NavLink`. Without `renderLink`, a plain `<a>` is rendered, with the `basePath` added. A parent whose path can't be filled in from the current path, like one with `**`, is shown as text. A breadcrumb with an empty label, like one set to `""` while data loads, is left out, so no link is left without a name.

`separator` is shown before each item after the first, and hidden from screen readers. It defaults to `/`. Pass `null` to add it with CSS instead. Other props, like `className` or a translated `aria-label`, are passed to the `nav`.

### JSON-LD for search engines

`BreadcrumbJsonLd` renders the trail for a path as a [`schema.org/BreadcrumbList`](https://schema.org/BreadcrumbList) in a `<script type="application/ld+json">` element, so search engines can show the trail in results. Pass the site's origin for the absolute URLs. The provider's `basePath` is added to them.

```typescript
<BreadcrumbJsonLd pathname={pathname} origin="https://example.com" />
```

For `/users/1`, it renders:

```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": "https://example.com/"
    },
    {
      "@type": "ListItem",
      "position": 2,
      "name": "Users",
      "item": "https://example.com/users"
    },
    {
      "@type": "ListItem",
      "position": 3,
      "name": "Jane",
      "item": "https://example.com/users/1"
    }
  ]
}
```

A string label is used as the name as it is. A function label is called with the breadcrumb's params, and used if it returns a string or a number. To name breadcrumbs another way, like from an i18n key in `meta`, pass `getName`. A breadcrumb without a name is left out, and in development builds a warning in the console names its path.

```typescript
<BreadcrumbJsonLd
  pathname={pathname}
  origin="https://example.com"
  getName={(breadcrumb) => (breadcrumb.meta ? t(breadcrumb.meta.key) : undefined)}
/>
```

To get the object without rendering it, for example to put it in the page head with your framework, use `buildBreadcrumbJsonLd(trail, { origin, basePath, currentPath, getName })`. Escape `<` before you put the JSON in a script element yourself.

The URLs are built from the definition paths with `replacePathParams`, like the links above, and characters a URL can't hold, like spaces in params, are encoded. So are `#`, `?` and a lone `%` in a param, so `c#` stays part of the path. The current page gets the current path as its URL. Pass `origin` with its scheme, like `https://example.com`: without it, development builds warn in the console. A breadcrumb whose path has `*` or `**` gets its URL from the current path: the current page gets the whole path, and a parent with `*` the part of it that its path matches. A parent with `**` is left out, because the part it matches can't be told apart. `buildBreadcrumbJsonLd` does this when you pass `currentPath`, the path without the base path. Without it, such breadcrumbs are left out. A parent with a `{param}` that the current path doesn't fill in, like `/orgs/{orgId}` above `/projects/{projectId}`, is left out too.

A breadcrumb with an empty name is left out too, so a label set to `""` while data loads doesn't end up in the JSON-LD.

### Update breadcrumb dynamically

To update a breadcrumb label based on external data (e.g., user details), use the `useBreadcrumb` hook. It sets the label while the component is mounted, updates it when the label or params change, and resets the breadcrumb to its initial state on unmount.

```typescript
// User.tsx
function User() {
  const { userId } = Route.useParams();
  const user = users.find((u) => u.id === userId);

  // Replace the label with the name of the user. {id} comes from the path.
  useBreadcrumb("/users/{id}", user?.name ?? "");

  return (
    <>
      <h3>{user?.name}</h3>
      <p>{user?.description}</p>
    </>
  );
}
```

Params passed to `useBreadcrumb` take precedence over the values from the path. You don't need to pass them for links to work. They are compared by value, so a new object on each render is fine:

```typescript
useBreadcrumb("/users/{id}", user?.name ?? "", { id: userId });
```

For more control, use `updateBreadcrumb` and `resetBreadcrumb` from `useBreadcrumbs` directly. `useBreadcrumb` calls them in a `useEffect`.

If no breadcrumb has the path passed to `updateBreadcrumb` or `useBreadcrumb`, the label applies once a breadcrumb with that path is added, for example when the definitions load after the page. In development builds, a warning in the console names the path, so a typo doesn't go unnoticed.
