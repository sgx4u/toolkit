// @vitest-environment happy-dom
import { expect, it } from "vitest";
import { createElement } from "./create-element.js";

it("sets attributes and keeps markup in a text as text", () => {
    const element = createElement(
        "a",
        { href: "#x", class: "link" },
        "<img onerror=alert(1)>",
        createElement("b", {}, "bold"),
    );

    expect(element.outerHTML).toBe(
        '<a href="#x" class="link">&lt;img onerror=alert(1)&gt;<b>bold</b></a>',
    );
    expect(element.querySelector("img")).toBeNull();
});
