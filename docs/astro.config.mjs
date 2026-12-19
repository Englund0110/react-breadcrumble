// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import starlight from "@astrojs/starlight";
import starlightLlmsTxt from "starlight-llms-txt";

export default defineConfig({
  site: "https://englund0110.github.io",
  base: "/react-breadcrumble",
  integrations: [
    starlight({
      title: "react-breadcrumble",
      description:
        "Router-agnostic, typed breadcrumbs for React, with dynamic labels and no dependencies.",
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/Englund0110/react-breadcrumble",
        },
      ],
      editLink: {
        baseUrl:
          "https://github.com/Englund0110/react-breadcrumble/edit/master/docs/",
      },
      sidebar: [
        { label: "Getting started", slug: "getting-started" },
        {
          label: "Concepts",
          items: [{ autogenerate: { directory: "concepts" } }],
        },
        { label: "API", slug: "api" },
        {
          label: "Recipes",
          items: [{ autogenerate: { directory: "recipes" } }],
        },
        {
          label: "Router guides",
          items: [{ autogenerate: { directory: "guides" } }],
        },
        { label: "Migrating from 2.x", slug: "migrating" },
      ],
      plugins: [
        starlightLlmsTxt({
          projectName: "react-breadcrumble",
          // The plugin can't render the React demos, so use the MDX source
          rawContent: true,
          description:
            "A React library for breadcrumbs. Define breadcrumbs by path and parent, wrap the app in BreadcrumbProvider, and read the trail for the current path with useBreadcrumbTrail. Works with any router.",
        }),
      ],
    }),
    react(),
  ],
  vite: {
    // react-breadcrumble is linked from the repository root, which has its
    // own copy of React. Use one copy, or hooks break.
    resolve: { dedupe: ["react", "react-dom"] },
  },
});
