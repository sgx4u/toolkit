import { describe, expect, it } from "vitest";
import { createExpansionBudget } from "../utils/expansion-budget.util.js";
import {
    escapeHtmlContent,
    renderInlineHtml,
    showHtml,
    writeAddressAttribute,
    writeTitleAttribute,
} from "./render-inline-html.js";

const context = {
    references: new Map(),
    budget: createExpansionBudget(0),
    allowHtml: false,
    keepLineBreaks: false,
};

describe("renderInlineHtml", () => {
    it("pairs runs by the rule of three", () => {
        expect(renderInlineHtml("*a**b*", context)).toBe("<em>a**b</em>");
        expect(renderInlineHtml("**a*", context)).toBe("*<em>a</em>");
    });
});

describe("markdown inline HTML helpers", () => {
    it("escapes, but not a single quote", () => {
        expect(escapeHtmlContent(`<'&">`)).toBe("&lt;'&amp;&quot;&gt;");
        expect(showHtml("a\nb", false)).toBe("a\nb");
    });

    it("writes attributes", () => {
        expect(writeAddressAttribute("src", "/%zz[1]")).toBe(
            ' src="/%25zz%5B1%5D"',
        );
        expect(writeAddressAttribute("href", "vbscript:x")).toBeUndefined();
        expect(writeTitleAttribute(undefined)).toBe("");
        expect(writeTitleAttribute("")).toBe("");
    });
});
