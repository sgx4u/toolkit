import { describe, expect, it } from "vitest";
import { isHexColor } from "./is-hex-color.js";

describe("isHexColor", () => {
    it("matches every documented example", () => {
        expect(isHexColor("#fff")).toBe(true);
        expect(isHexColor("ffffff")).toBe(true);
        expect(isHexColor("#ffff")).toBe(true);
        expect(isHexColor("ggg")).toBe(false);
        expect(isHexColor({ text: "#abc", allowShort: false })).toBe(false);
    });

    it.each([
        { text: "#abcd", options: { allowShort: false }, expected: false },
        { text: "#aabbccdd", options: { allowAlpha: false }, expected: false },
        { text: "#abcd", options: { allowAlpha: false }, expected: false },
        {
            text: "#aabbcc",
            options: { allowShort: false, allowAlpha: false },
            expected: true,
        },
        { text: "#abcde", options: {}, expected: false },
        { text: "#aabbccd", options: {}, expected: false },
        { text: "#aabbccdd", options: {}, expected: true },
        { text: "##fff", options: {}, expected: false },
        { text: " #fff", options: {}, expected: false },
    ])("returns $expected for $text", ({ text, options, expected }) => {
        expect(isHexColor({ text, ...options })).toBe(expected);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isHexColor("")).toBe(false);
        expect(isHexColor("👨‍👩‍👧")).toBe(false);
        expect(isHexColor("e\u0301")).toBe(false);
        expect(isHexColor("مرحبا")).toBe(false);
        expect(isHexColor("你好")).toBe(false);
        expect(isHexColor("#fff\r\n")).toBe(false);
        expect(isHexColor("\uD800")).toBe(false);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "#aabbcc",
            allowShort: false,
            allowAlpha: false,
        });
        expect(isHexColor(input)).toBe(true);
        expect(input).toEqual({
            text: "#aabbcc",
            allowShort: false,
            allowAlpha: false,
        });
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isHexColor(`#${"a".repeat(100_000)}`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
