// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { BreadcrumbProvider } from "../src/BreadcrumbContext";
import { Breadcrumbs, type BreadcrumbsProps } from "../src/Breadcrumbs";
import type { Breadcrumb } from "../src/types";
import { definitions } from "./fixtures";

afterEach(cleanup);

const renderBreadcrumbs = (
  props: BreadcrumbsProps,
  {
    breadcrumbs = definitions,
    basePath,
  }: { breadcrumbs?: Breadcrumb[]; basePath?: string } = {},
) =>
  render(
    <BreadcrumbProvider breadcrumbs={breadcrumbs} basePath={basePath}>
      <Breadcrumbs {...props} />
    </BreadcrumbProvider>,
  );

const links = () =>
  screen
    .queryAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("href")]);

describe("Breadcrumbs", () => {
  test("renders a nav with an ordered list of the trail", () => {
    renderBreadcrumbs({ pathname: "/users/1" });
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const items = within(nav).getAllByRole("listitem");
    expect(nav.querySelector("ol")).not.toBeNull();
    expect(items.map((item) => item.textContent)).toStrictEqual([
      "Home",
      "/Users",
      "/User",
    ]);
  });

  test("links each breadcrumb before the current page", () => {
    renderBreadcrumbs({ pathname: "/users/1/posts" });
    expect(links()).toStrictEqual([
      ["Home", "/"],
      ["Users", "/users"],
      ["User", "/users/1"],
    ]);
  });

  test("marks the current page with aria-current and doesn't link it", () => {
    renderBreadcrumbs({ pathname: "/users/1" });
    const current = screen.getByText("User");
    expect(current.getAttribute("aria-current")).toBe("page");
    expect(current.closest("a")).toBeNull();
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  test("hides the separators from screen readers", () => {
    renderBreadcrumbs({ pathname: "/users/1" });
    const separators = document.querySelectorAll('[aria-hidden="true"]');
    expect([...separators].map((s) => s.textContent)).toStrictEqual(["/", "/"]);
  });

  test("renders the separator prop between the items", () => {
    renderBreadcrumbs({ pathname: "/users/1", separator: <b>›</b> });
    const separators = document.querySelectorAll('[aria-hidden="true"]');
    expect([...separators].map((s) => s.innerHTML)).toStrictEqual([
      "<b>›</b>",
      "<b>›</b>",
    ]);
  });

  test("renders no separator when it is null", () => {
    renderBreadcrumbs({ pathname: "/users/1", separator: null });
    expect(document.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  test("renders the links with renderLink", () => {
    renderBreadcrumbs({
      pathname: "/users/1/posts",
      renderLink: ({ href, children, breadcrumb }) => (
        <a href={`#${href}`} data-path={breadcrumb.path}>
          {children}
        </a>
      ),
    });
    expect(links()).toStrictEqual([
      ["Home", "#/"],
      ["Users", "#/users"],
      ["User", "#/users/1"],
    ]);
    expect(screen.getByText("User").dataset["path"]).toBe("/users/{id}");
  });

  test("gives renderLink the href without the base path", () => {
    const hrefs: string[] = [];
    renderBreadcrumbs(
      {
        pathname: "/app/users/1",
        renderLink: ({ href, children }) => {
          hrefs.push(href);
          return <a href={href}>{children}</a>;
        },
      },
      { basePath: "/app" },
    );
    expect(hrefs).toStrictEqual(["/", "/users"]);
  });

  test("adds the base path to the default links", () => {
    renderBreadcrumbs({ pathname: "/app/users/1" }, { basePath: "/app" });
    expect(links()).toStrictEqual([
      ["Home", "/app"],
      ["Users", "/app/users"],
    ]);
  });

  test("calls a function label with the breadcrumb's params", () => {
    renderBreadcrumbs(
      { pathname: "/users/1/posts" },
      {
        breadcrumbs: [
          { path: "/users/{id}", label: ({ id }) => `User ${id}` },
          { path: "/users/{id}/posts", label: "Posts", parent: "/users/{id}" },
        ],
      },
    );
    expect(links()).toStrictEqual([["User 1", "/users/1"]]);
  });

  test("links a parent with * to the part of the path it matches", () => {
    renderBreadcrumbs({ pathname: "/users/1/posts/2/intro/comments" });
    expect(links().at(-1)).toStrictEqual([
      "Post section",
      "/users/1/posts/2/intro",
    ]);
  });

  test("shows a parent with ** as text", () => {
    renderBreadcrumbs(
      { pathname: "/docs/a/b/edit" },
      {
        breadcrumbs: [
          { path: "/docs/**", label: "Docs" },
          { path: "/docs/**/edit", label: "Edit", parent: "/docs/**" },
        ],
      },
    );
    expect(links()).toStrictEqual([]);
    expect(screen.getByText("Docs").tagName).toBe("LI");
  });

  test("leaves out breadcrumbs with an empty label", () => {
    renderBreadcrumbs(
      { pathname: "/users/1/posts" },
      {
        breadcrumbs: [
          { path: "/", label: "Home" },
          { path: "/users", label: " ", parent: "/" },
          { path: "/users/{id}", label: () => null, parent: "/users" },
          { path: "/users/{id}/posts", label: "", parent: "/users/{id}" },
        ],
      },
    );
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toStrictEqual(["Home"]);
    expect(links()).toStrictEqual([["Home", "/"]]);
    expect(document.querySelector('[aria-current="page"]')).toBeNull();
  });

  test("passes other props to the nav", () => {
    renderBreadcrumbs({
      pathname: "/users",
      className: "crumbs",
      "aria-label": "Brødkrummer",
    });
    const nav = screen.getByRole("navigation", { name: "Brødkrummer" });
    expect(nav.className).toBe("crumbs");
  });

  test("renders nothing for an empty trail", () => {
    const { container } = renderBreadcrumbs({ pathname: "/does-not-exist" });
    expect(container.innerHTML).toBe("");
  });
});
