import { describe, expect, it } from "vitest";
import { unescapeHtml } from "../unescape-html/unescape-html.js";
import { escapeHtml } from "./escape-html.js";

describe("escapeHtml", () => {
    it("escapes the five markup characters", () => {
        expect(escapeHtml(`<a href="x">'`)).toBe(
            "&lt;a href=&quot;x&quot;&gt;&#39;",
        );
        expect(escapeHtml("Fish & chips")).toBe("Fish &amp; chips");
        expect(escapeHtml("")).toBe("");
        expect(escapeHtml("plain")).toBe("plain");
    });

    it("copies unicode text and round-trips the five characters", () => {
        expect(escapeHtml("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(escapeHtml("e\u0301")).toBe("e\u0301");
        expect(escapeHtml("a\r\nb")).toBe("a\r\nb");
        expect(escapeHtml("\uD800")).toBe("\uD800");
        expect(unescapeHtml(escapeHtml(`&<>"'`))).toBe(`&<>"'`);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(escapeHtml("<".repeat(100_000)).startsWith("&lt;")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
