// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { BreadcrumbProvider } from "../src/BreadcrumbContext";
import { BreadcrumbJsonLd } from "../src/BreadcrumbJsonLd";
import type { Breadcrumb } from "../src/types";
import { definitions } from "./fixtures";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const renderJsonLd = (
  pathname: string,
  {
    breadcrumbs = definitions,
    basePath,
  }: { breadcrumbs?: Breadcrumb[]; basePath?: string } = {},
) =>
  render(
    <BreadcrumbProvider breadcrumbs={breadcrumbs} basePath={basePath}>
      <BreadcrumbJsonLd pathname={pathname} origin="https://example.com" />
    </BreadcrumbProvider>,
  );

const readScript = (container: HTMLElement) =>
  container.querySelector('script[type="application/ld+json"]');

const readItems = (container: HTMLElement): unknown => {
  const json = readScript(container)?.textContent ?? "null";
  return (JSON.parse(json) as { itemListElement: unknown }).itemListElement;
};

describe("BreadcrumbJsonLd", () => {
  test("renders the trail for the path as JSON-LD", () => {
    const { container } = renderJsonLd("/users/1");
    expect(readItems(container)).toStrictEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://example.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Users",
        item: "https://example.com/users",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "User",
        item: "https://example.com/users/1",
      },
    ]);
  });

  test("adds the provider's base path to the URLs", () => {
    const { container } = renderJsonLd("/app/users", { basePath: "/app" });
    expect(readItems(container)).toStrictEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://example.com/app",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Users",
        item: "https://example.com/app/users",
      },
    ]);
  });

  test("takes the URL of a wildcard page from the pathname", () => {
    const { container } = renderJsonLd("/app/docs/a/b", {
      breadcrumbs: [{ path: "/docs/**", label: "Docs" }],
      basePath: "/app",
    });
    expect(readItems(container)).toStrictEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Docs",
        item: "https://example.com/app/docs/a/b",
      },
    ]);
  });

  test("renders nothing for an empty trail", () => {
    const { container } = renderJsonLd("/does-not-exist");
    expect(container.innerHTML).toBe("");
  });

  test("escapes a label that would close the script element", () => {
    const { container } = renderJsonLd("/", {
      breadcrumbs: [{ path: "/", label: "</script><b>Home & co</b>" }],
    });
    const html = container.innerHTML;
    expect(html).not.toContain("</script><b>");
    expect(container.querySelector("b")).toBeNull();
    expect(readItems(container)).toStrictEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "</script><b>Home & co</b>",
        item: "https://example.com/",
      },
    ]);
  });

  test("uses getName to name the breadcrumbs", () => {
    const { container } = render(
      <BreadcrumbProvider breadcrumbs={definitions}>
        <BreadcrumbJsonLd
          pathname="/users"
          origin="https://example.com"
          getName={(breadcrumb) => breadcrumb.path}
        />
      </BreadcrumbProvider>,
    );
    expect(readItems(container)).toStrictEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "/",
        item: "https://example.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "/users",
        item: "https://example.com/users",
      },
    ]);
  });
});
