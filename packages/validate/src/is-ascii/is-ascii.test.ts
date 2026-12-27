import { describe, expect, it } from "vitest";
import { isAscii } from "./is-ascii.js";

describe("isAscii", () => {
    it("matches every documented example", () => {
        expect(isAscii("abc\n")).toBe(true);
        expect(isAscii("")).toBe(true);
        expect(isAscii("é")).toBe(false);
    });

    it("covers emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isAscii("👨‍👩‍👧")).toBe(false);
        expect(isAscii("e\u0301")).toBe(false);
        expect(isAscii("مرحبا")).toBe(false);
        expect(isAscii("你好")).toBe(false);
        expect(isAscii("a\r\nb")).toBe(true);
        expect(isAscii("\uD800")).toBe(false);
        expect(isAscii("\u007f")).toBe(true);
        expect(isAscii("\u0080")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isAscii(`${"a".repeat(100_000)}é`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
