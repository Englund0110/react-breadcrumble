# react-breadcrumble with React Router

An example of [react-breadcrumble](https://github.com/Englund0110/react-breadcrumble) with [React Router](https://reactrouter.com/).

- `src/main.tsx` defines the breadcrumbs and wraps the router in `BreadcrumbProvider`.
- `src/components/Breadcrumbs.tsx` renders the trail for the current path with `useBreadcrumbTrail`.
- `src/routes/user.tsx` shows the user's name in the trail with `useBreadcrumb`. The `{userId}` param is read from the URL.

[Open in StackBlitz](https://stackblitz.com/github/Englund0110/react-breadcrumble/tree/master/examples/with-react-router)

## Run it locally

From this folder:

```bash
pnpm install
pnpm dev
```

Then open the URL that Vite prints, usually http://localhost:5173.

`pnpm build` builds the example, and `pnpm lint` lints it.
