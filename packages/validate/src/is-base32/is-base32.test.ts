import { describe, expect, it } from "vitest";
import { isBase32 } from "./is-base32.js";

describe("isBase32", () => {
    it("matches every documented example", () => {
        expect(isBase32("MZXW6===")).toBe(true);
        expect(isBase32("MZXW6YQ")).toBe(true);
        expect(isBase32("018")).toBe(false);
        expect(isBase32("")).toBe(true);
    });

    it.each([
        { text: "ME======", expected: true },
        { text: "MFRA====", expected: true },
        { text: "MFRGG===", expected: true },
        { text: "MFRGGZA=", expected: true },
        { text: "ABC=====", expected: false },
        { text: "ABCDEF==", expected: false },
        { text: "MZXW6=", expected: false },
        { text: "MZXW6=A", expected: false },
        { text: "MZXW6=======", expected: false },
        { text: "MZX", expected: false },
        { text: "MFRGG", expected: true },
        { text: "!!!!", expected: false },
        { text: "mzxw6===", expected: true },
    ])("returns $expected for $text", ({ text, expected }) => {
        expect(isBase32(text)).toBe(expected);
    });

    it("covers emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isBase32("👨‍👩‍👧")).toBe(false);
        expect(isBase32("e\u0301")).toBe(false);
        expect(isBase32("مرحبا")).toBe(false);
        expect(isBase32("你好")).toBe(false);
        expect(isBase32("MZXW6===\r\n")).toBe(false);
        expect(isBase32("\uD800")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isBase32(`${"A".repeat(100_000)}!`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
