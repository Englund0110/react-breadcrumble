# react-breadcrumble

[![npm version](https://img.shields.io/npm/v/react-breadcrumble)](https://www.npmjs.com/package/react-breadcrumble)
[![npm downloads](https://img.shields.io/npm/dw/react-breadcrumble)](https://www.npmjs.com/package/react-breadcrumble)
[![bundle size](https://img.shields.io/bundlejs/size/react-breadcrumble)](https://bundlejs.com/?q=react-breadcrumble)
[![CI](https://github.com/Englund0110/react-breadcrumble/actions/workflows/node.js.yml/badge.svg?branch=master)](https://github.com/Englund0110/react-breadcrumble/actions/workflows/node.js.yml)
[![license](https://img.shields.io/npm/l/react-breadcrumble)](LICENSE)

Breadcrumbs for React: define them by path, get the trail for the current page, with any router.

![A breadcrumb trail, Home › Users › Jane Doe, with the user's name set from the page](.github/assets/breadcrumb-trail.png)

**[Documentation](https://englund0110.github.io/react-breadcrumble/)** · [Live examples](#examples) · [API](#api)

## Why react-breadcrumble

- **Router-agnostic.** Pass the current path from React Router, TanStack Router, Next.js or your own router.
- **Typed.** Written in TypeScript, with a type parameter for your own `meta` data.
- **No dependencies.** React is the only peer dependency. The bundle size is checked in CI.
- **Dynamic labels.** Labels can be functions of the path params, or be set from a page with `useBreadcrumb` once data loads.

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
import { BreadcrumbProvider, useBreadcrumbTrail } from "react-breadcrumble";
const breadcrumbs = [
  { label: "Home", path: "/" },
  { label: "Users", path: "/users", parent: "/" },
  { label: "User", path: "/users/{id}", parent: "/users" },
];

function Breadcrumbs() {
  const trail = useBreadcrumbTrail(useLocation().pathname); // from your router
  return <nav>{trail.map((b) => b.label).join(" › ")}</nav>;
}
<BreadcrumbProvider breadcrumbs={breadcrumbs}>
  <App />
</BreadcrumbProvider>;
```

For `/users/1`, `Breadcrumbs` renders Home › Users › User. See [getting started](https://englund0110.github.io/react-breadcrumble/getting-started/) for a full component with links.

## API

| Export                                                   | What it does                                                                                                           |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `BreadcrumbProvider`                                     | Holds the definitions (`breadcrumbs`) and an optional `basePath`. Follows changes to the list.                         |
| `useBreadcrumbTrail(pathname)`                           | The trail for a path, from the root to the current page, with `params` filled in. Memoized.                            |
| `useBreadcrumb(path, label, params?)`                    | Sets a breadcrumb's label while the component is mounted, and resets it on unmount.                                    |
| `useBreadcrumbs()`                                       | The context: `breadcrumbs`, `setBreadcrumbs`, `updateBreadcrumb`, `resetBreadcrumb`, `getBreadcrumbTrail`, `basePath`. |
| `BreadcrumbJsonLd`                                       | Renders the trail as a `schema.org/BreadcrumbList` for search engines.                                                 |
| `buildBreadcrumbJsonLd(trail, options)`                  | The `BreadcrumbList` object, to render yourself.                                                                       |
| `buildBreadcrumbTrail(currentPath, definitions, trail?)` | Builds a trail without the provider.                                                                                   |
| `matchBreadcrumbByPath(path, definitions)`               | The most specific definition that matches a path, or `undefined`.                                                      |
| `replacePathParams(path, params?)`                       | Fills `{name}` in a path: `/users/{id}` with `{ id: "1" }` gives `/users/1`.                                           |
| `stripBasePath(path, basePath)`                          | Removes a base path: `/app/users` with `/app` gives `/users`.                                                          |
| `BreadcrumbContext`                                      | The React context behind the hooks.                                                                                    |

Types: `Breadcrumb`, `BreadcrumbLabel`, `BreadcrumbContextType`, `BreadcrumbProviderProps`, `BreadcrumbJsonLdProps`, `BreadcrumbJsonLdOptions`, `BreadcrumbListJsonLd`, `BreadcrumbListItemJsonLd`.

The [API reference](https://englund0110.github.io/react-breadcrumble/api/) has the details.

## Path patterns

| Pattern   | Matches                    | Example                                          |
| --------- | -------------------------- | ------------------------------------------------ |
| `{param}` | One segment, read as param | `/users/{id}` matches `/users/1`                 |
| `*`       | One segment                | `/docs/*` matches `/docs/intro`                  |
| `**`      | One or more segments       | `/docs/**` matches `/docs/intro` and `/docs/a/b` |

If several definitions match, the most specific one wins: a static segment beats `{param}`, which beats `*`, which beats `**`. Trailing slashes are ignored.

## Guides

- [Definitions](https://englund0110.github.io/react-breadcrumble/concepts/definitions/), [parents](https://englund0110.github.io/react-breadcrumble/concepts/parents/), [params](https://englund0110.github.io/react-breadcrumble/concepts/params/) and [wildcards and base path](https://englund0110.github.io/react-breadcrumble/concepts/wildcards/)
- [Dynamic labels](https://englund0110.github.io/react-breadcrumble/recipes/dynamic-labels/), [icons and i18n with `meta`](https://englund0110.github.io/react-breadcrumble/recipes/metadata/), [hidden breadcrumbs](https://englund0110.github.io/react-breadcrumble/recipes/hidden/) and [JSON-LD](https://englund0110.github.io/react-breadcrumble/recipes/json-ld/)
- [React Router](https://englund0110.github.io/react-breadcrumble/guides/react-router/) and [TanStack Router](https://englund0110.github.io/react-breadcrumble/guides/tanstack-router/)

For AI coding assistants, the docs are also at [`llms.txt`](https://englund0110.github.io/react-breadcrumble/llms.txt).

## Examples

- [With React Router](https://stackblitz.com/github/Englund0110/react-breadcrumble/tree/master/examples/with-react-router) on StackBlitz
- [With TanStack Router](https://stackblitz.com/github/Englund0110/react-breadcrumble/tree/master/examples/with-tanstack-router) on StackBlitz

The source is in [`examples/`](examples).

## License

[MIT](LICENSE)
