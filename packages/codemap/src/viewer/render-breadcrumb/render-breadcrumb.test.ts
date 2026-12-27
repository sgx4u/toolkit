// @vitest-environment happy-dom
import { expect, it } from "vitest";
import { renderBreadcrumb } from "./render-breadcrumb.js";

it("links every step up, marks the open layer, and links back to the origin", () => {
    const element = renderBreadcrumb({
        kind: "layer",
        id: "dir:src/search",
        crumbs: [
            { id: "project:root", label: "shelf" },
            { id: "dir:src", label: "src" },
            { id: "dir:src/search", label: "search" },
        ],
        origin: { id: "dir:src/bookmarks", label: "bookmarks" },
    });

    expect(
        [...element.querySelectorAll("a")].map((link) => [
            link.textContent,
            link.getAttribute("href"),
        ]),
    ).toEqual([
        ["shelf", "#project:root"],
        ["src", "#dir:src"],
        ["bookmarks", "#dir:src/bookmarks"],
    ]);
    expect(element.querySelector("[aria-current=page]")?.textContent).toBe(
        "search",
    );
    expect(element.querySelector("p")?.textContent).toBe("Came from bookmarks");
});
