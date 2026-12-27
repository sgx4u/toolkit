import { describe, expect, it } from "vitest";
import { findSection } from "./find-section.util.js";

describe("findSection", () => {
    it("spans from the heading to the next h2, or to the end", () => {
        const page = '<h2 id="a">A</h2>\none\n<h2 class="x" id="b">B</h2>\ntwo';
        const first = findSection(page, "a");
        expect(page.slice(first?.start, first?.end)).toBe(
            '<h2 id="a">A</h2>\none\n',
        );
        expect(findSection(page, "b")?.end).toBe(page.length);
        expect(findSection(page, "c")).toBeUndefined();
    });
});
