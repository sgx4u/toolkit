import { describe, expect, it } from "vitest";
import { unescapeHtml } from "./unescape-html.js";

describe("unescapeHtml", () => {
    it("reverses the five named escapes and numeric references", () => {
        expect(unescapeHtml("&amp;&lt;&gt;&quot;&#39;")).toBe(`&<>"'`);
        expect(unescapeHtml("&#65;")).toBe("A");
        expect(unescapeHtml("&#x41;")).toBe("A");
        expect(unescapeHtml("&#X41;")).toBe("A");
        expect(unescapeHtml("&#00065;")).toBe("A");
        expect(unescapeHtml(`&#${"0".repeat(40)}65;`)).toBe("A");
        expect(unescapeHtml(`&#x${"0".repeat(40)}41;`)).toBe("A");
        expect(unescapeHtml("")).toBe("");
    });

    it("leaves other names and invalid numbers unchanged", () => {
        expect(unescapeHtml("&nbsp;")).toBe("&nbsp;");
        expect(unescapeHtml("&AMP;")).toBe("&AMP;");
        expect(unescapeHtml("&#x;")).toBe("&#x;");
        expect(unescapeHtml("&#;")).toBe("&#;");
        expect(unescapeHtml("&#x110000;")).toBe("&#x110000;");
        expect(unescapeHtml("&#xD800;")).toBe("&#xD800;");
        expect(unescapeHtml("&amp")).toBe("&amp");
        expect(unescapeHtml("&amp;lt;")).toBe("&lt;");
        expect(unescapeHtml("&")).toBe("&");
        expect(unescapeHtml("&#999999999999;")).toBe("&#999999999999;");
        expect(unescapeHtml("&#12a;")).toBe("&#12a;");
        expect(unescapeHtml("&#xZZ;")).toBe("&#xZZ;");
        expect(unescapeHtml("&#xab;")).toBe("\u00ab");
        expect(unescapeHtml("&#xAB;")).toBe("\u00ab");
        expect(unescapeHtml("&constructor;&toString;&amp;")).toBe(
            "&constructor;&toString;&",
        );
    });

    it("copies unicode text", () => {
        expect(unescapeHtml("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(unescapeHtml("e\u0301")).toBe("e\u0301");
        expect(unescapeHtml("a\r\nb")).toBe("a\r\nb");
        expect(unescapeHtml("\uD800")).toBe("\uD800");
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(unescapeHtml("&".repeat(100_000))).toHaveLength(100_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
