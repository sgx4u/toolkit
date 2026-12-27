import { describe, expect, it } from "vitest";
import { isSemVer } from "./is-sem-ver.js";

describe("isSemVer", () => {
    it("matches every documented example", () => {
        expect(isSemVer("1.2.3")).toBe(true);
        expect(isSemVer("1.2.3-alpha.1+build")).toBe(true);
        expect(isSemVer("v1.2.3")).toBe(false);
        expect(isSemVer({ text: "v1.2.3", allowPrefixV: true })).toBe(true);
        expect(isSemVer("1.2")).toBe(false);
    });

    it.each([
        { text: "1.2.3", options: { allowPrefixV: true }, expected: true },
        { text: "v1.2.3", options: {}, expected: false },
        { text: "x1.2.3", options: { allowPrefixV: true }, expected: false },
        { text: "V1.2.3", options: { allowPrefixV: true }, expected: true },
        { text: "01.2.3", options: {}, expected: false },
        { text: "1.2.3-", options: {}, expected: false },
        { text: "1.2.3+", options: {}, expected: false },
        { text: "1.2.3-01", options: {}, expected: false },
        { text: "1.2.3-alpha.01a", options: {}, expected: true },
        { text: "0.0.0", options: {}, expected: true },
        { text: "1..3", options: {}, expected: false },
        { text: ".2.3", options: {}, expected: false },
        { text: "1.2.3+.", options: {}, expected: false },
        { text: "1.2.3-.", options: {}, expected: false },
        { text: "1.2.3-alpha_1", options: {}, expected: false },
        { text: "1.2.x", options: {}, expected: false },
    ])("returns $expected for $text", ({ text, options, expected }) => {
        expect(isSemVer({ text, ...options })).toBe(expected);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isSemVer("")).toBe(false);
        expect(isSemVer("👨‍👩‍👧")).toBe(false);
        expect(isSemVer("e\u0301")).toBe(false);
        expect(isSemVer("مرحبا")).toBe(false);
        expect(isSemVer("你好")).toBe(false);
        expect(isSemVer("1.2.3\r\n")).toBe(false);
        expect(isSemVer("\uD800")).toBe(false);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "v1.2.3", allowPrefixV: true });
        expect(isSemVer(input)).toBe(true);
        expect(input).toEqual({ text: "v1.2.3", allowPrefixV: true });
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isSemVer(`1.2.3-${"a".repeat(100_000)}!`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
