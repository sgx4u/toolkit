import { describe, expect, it } from "vitest";
import { escapeJavaScriptString } from "./escape-javascript-string.js";

describe("escapeJavaScriptString", () => {
    it("escapes quotes, controls and template substitutions", () => {
        expect(escapeJavaScriptString('a"b')).toBe('a\\"b');
        expect(escapeJavaScriptString("a\nb")).toBe("a\\nb");
        expect(escapeJavaScriptString("\u2028")).toBe("\\u2028");
        expect(escapeJavaScriptString("${a} $b")).toBe("\\${a} $b");
        expect(escapeJavaScriptString("<")).toBe("\\u003c");
        expect(escapeJavaScriptString("\u0001")).toBe("\\u0001");
    });

    it("copies unicode text", () => {
        expect(escapeJavaScriptString("")).toBe("");
        expect(escapeJavaScriptString("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(escapeJavaScriptString("e\u0301")).toBe("e\u0301");
        expect(escapeJavaScriptString("a\r\nb")).toBe("a\\r\\nb");
        expect(escapeJavaScriptString("\uD800")).toBe("\uD800");
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(
            escapeJavaScriptString('"'.repeat(100_000)).startsWith('\\"'),
        ).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
