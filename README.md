# react-breadcrumble

[![npm version](https://img.shields.io/npm/v/react-breadcrumble)](https://www.npmjs.com/package/react-breadcrumble)
[![npm downloads](https://img.shields.io/npm/dw/react-breadcrumble)](https://www.npmjs.com/package/react-breadcrumble)
[![bundle size](https://img.shields.io/bundlejs/size/react-breadcrumble)](https://bundlejs.com/?q=react-breadcrumble)
[![CI](https://github.com/Englund0110/react-breadcrumble/actions/workflows/node.js.yml/badge.svg?branch=master)](https://github.com/Englund0110/react-breadcrumble/actions/workflows/node.js.yml)
[![license](https://img.shields.io/npm/l/react-breadcrumble)](LICENSE)

Breadcrumbs for React, built from a list of paths and their parents. See the [documentation](https://englund0110.github.io/react-breadcrumble/).

It doesn't depend on a router. You give it the current path, and it gives you the trail. Labels can come from the path params, or a page can set them once its data has loaded. React is the only peer dependency.

![The React Router example on a user's resume page, with the trail Home / Users / Jane Doe / Resume](.github/assets/breadcrumb-trail.png)

## Install

```sh
pnpm add react-breadcrumble
```

```sh
npm install react-breadcrumble
```

```sh
yarn add react-breadcrumble
```

React 18.3 or 19 is required.

## Quick start

```tsx
// main.tsx
import { BreadcrumbProvider } from "react-breadcrumble";

const breadcrumbs = [
  { label: "Home", path: "/" },
  { label: "Users", path: "/users", parent: "/" },
  { label: "User", path: "/users/{id}", parent: "/users" },
];

createRoot(document.getElementById("root")!).render(
  <BreadcrumbProvider breadcrumbs={breadcrumbs}>
    <App />
  </BreadcrumbProvider>,
);
```

```tsx
// Breadcrumbs.tsx
import { Link, useLocation } from "react-router";
import { replacePathParams, useBreadcrumbTrail } from "react-breadcrumble";

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const trail = useBreadcrumbTrail(pathname);

  return (
    <ol>
      {trail.map((breadcrumb) => (
        <li key={breadcrumb.path}>
          <Link to={replacePathParams(breadcrumb.path, breadcrumb.params)}>
            {typeof breadcrumb.label === "function"
              ? breadcrumb.label(breadcrumb.params ?? {})
              : breadcrumb.label}
          </Link>
        </li>
      ))}
    </ol>
  );
}
```

On `/users/1` this renders Home › Users › User. Any router works, as long as you pass `useBreadcrumbTrail` the current path.

## API

| Export                                                   | What it does                                                                                                                       |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `BreadcrumbProvider`                                     | Holds the definitions (`breadcrumbs`) and an optional `basePath`. Follows changes to the list.                                     |
| `useBreadcrumbTrail(pathname)`                           | The trail for a path, from the root to the current page, with `params` filled in. Memoized.                                        |
| `useBreadcrumb(path, label, params?)`                    | Sets a breadcrumb's label while the component is mounted, and resets it on unmount.                                                |
| `useBreadcrumbs()`                                       | Returns the context with `breadcrumbs`, `setBreadcrumbs`, `updateBreadcrumb`, `resetBreadcrumb`, `getBreadcrumbTrail`, `basePath`. |
| `BreadcrumbJsonLd`                                       | Renders the trail as a `schema.org/BreadcrumbList` for search engines.                                                             |
| `buildBreadcrumbJsonLd(trail, options)`                  | The `BreadcrumbList` object, to render yourself.                                                                                   |
| `buildBreadcrumbTrail(currentPath, definitions, trail?)` | Builds a trail without the provider.                                                                                               |
| `matchBreadcrumbByPath(path, definitions)`               | The most specific definition that matches a path, or `undefined`.                                                                  |
| `replacePathParams(path, params?)`                       | Fills `{name}` in a path, so `/users/{id}` with `{ id: "1" }` gives `/users/1`.                                                    |
| `stripBasePath(path, basePath)`                          | Removes a base path, so `/app/users` with `/app` gives `/users`.                                                                   |
| `BreadcrumbContext`                                      | The React context behind the hooks.                                                                                                |

## Path patterns

| Pattern   | Matches                    | Example                                          |
| --------- | -------------------------- | ------------------------------------------------ |
| `{param}` | One segment, read as param | `/users/{id}` matches `/users/1`                 |
| `*`       | One segment                | `/docs/*` matches `/docs/intro`                  |
| `**`      | One or more segments       | `/docs/**` matches `/docs/intro` and `/docs/a/b` |

If several definitions match, the most specific one wins. A static segment beats `{param}`, which beats `*`, which beats `**`. Trailing slashes are ignored.

## Guides

- [Definitions](https://englund0110.github.io/react-breadcrumble/concepts/definitions/), [parents](https://englund0110.github.io/react-breadcrumble/concepts/parents/), [params](https://englund0110.github.io/react-breadcrumble/concepts/params/) and [wildcards](https://englund0110.github.io/react-breadcrumble/concepts/wildcards/)
- [Dynamic labels](https://englund0110.github.io/react-breadcrumble/recipes/dynamic-labels/), [icons and i18n with `meta`](https://englund0110.github.io/react-breadcrumble/recipes/metadata/), [hidden breadcrumbs](https://englund0110.github.io/react-breadcrumble/recipes/hidden/) and [JSON-LD](https://englund0110.github.io/react-breadcrumble/recipes/json-ld/)
- [React Router](https://englund0110.github.io/react-breadcrumble/guides/react-router/) and [TanStack Router](https://englund0110.github.io/react-breadcrumble/guides/tanstack-router/)

## Examples

- [With React Router](https://stackblitz.com/github/Englund0110/react-breadcrumble/tree/master/examples/with-react-router) on StackBlitz
- [With TanStack Router](https://stackblitz.com/github/Englund0110/react-breadcrumble/tree/master/examples/with-tanstack-router) on StackBlitz

The source is in [`examples/`](examples).

## Migrating from 2.x

3.0.0 has breaking changes, with no deprecation release before it.

### `params` is an object

`params` is a `Record<string, string>` on a breadcrumb, in `updateBreadcrumb` and in `replacePathParams`.

```ts
// 2.x
updateBreadcrumb("/users/{id}", "Alice", [{ key: "id", value: "1" }]);

// 3.0
updateBreadcrumb("/users/{id}", "Alice", { id: "1" });
```

### `label` can be a function

A label is a string, or a function that gets the params and returns what to show. Code that renders a label handles both.

```tsx
// 2.x
<li>{breadcrumb.label}</li>

// 3.0
<li>
  {typeof breadcrumb.label === "function"
    ? breadcrumb.label(breadcrumb.params ?? {})
    : breadcrumb.label}
</li>
```

### `setBreadcrumbs` is removed

Keep the list in state and pass it to the provider. To set the label of one page, use `useBreadcrumb`.

```tsx
// 2.x
const { setBreadcrumbs } = useBreadcrumbs();
setBreadcrumbs(newList);

// 3.0
const [breadcrumbs, setBreadcrumbs] = useState(initialList);
<BreadcrumbProvider breadcrumbs={breadcrumbs}>{children}</BreadcrumbProvider>;
setBreadcrumbs(newList);
```

### The provider follows the `breadcrumbs` prop

In 2.x, a list passed after mount was ignored. Now the provider uses it. The list is compared by content, so an inline list with the same contents changes nothing, unless it has an inline function label. Labels set with `updateBreadcrumb` stay until `resetBreadcrumb`, also when the path is removed and added back.

### Matching and the trail

- `**` matches one or more segments, anywhere in the path. In 2.x it acted as two `*` and matched one segment of two or more characters.
- Trailing slashes are ignored, so `/users/` matches `/users`.
- Breadcrumbs in the trail get `params` from the path, so on `/users/1/posts` the `/users/{id}` breadcrumb gets `{ id: "1" }`. Params set with `updateBreadcrumb` take precedence.

## License

[MIT](LICENSE)
