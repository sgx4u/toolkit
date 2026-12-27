import { describe, expect, it } from "vitest";
import { isRgbColor } from "./is-rgb-color.js";

describe("isRgbColor", () => {
    it("matches every documented example", () => {
        expect(isRgbColor("rgb(1, 2, 3)")).toBe(true);
        expect(isRgbColor("rgb(1 2 3 / 0.5)")).toBe(true);
        expect(isRgbColor("rgb(255 0 0 / 0.5)")).toBe(true);
        expect(isRgbColor("red")).toBe(false);
    });

    it.each([
        { text: "rgb(255 0 0)", expected: true },
        { text: "rgb(255 0 0 / 50%)", expected: true },
        { text: "rgb(255 0 0 / 2)", expected: false },
        { text: "rgb(255 0 0 / )", expected: false },
        { text: "rgb(255 0 0 / 0.5 0.5)", expected: false },
        { text: "rgb(255 0 0 / 1 / 2)", expected: false },
        { text: "rgb(255 0)", expected: false },
        { text: "rgb(255, 0, 0, 0.5)", expected: true },
        { text: "rgb(255, 0, 0 / 1)", expected: false },
        { text: "rgb(255,,0)", expected: false },
        { text: "rgb(255,0,0,1,1)", expected: false },
        { text: "rgb()", expected: false },
        { text: "hsl(255 0 0)", expected: false },
        { text: "rgb(300 0 0)", expected: false },
        { text: "rgb(101% 0% 0%)", expected: false },
        { text: "rgb(100% 0 0)", expected: false },
        { text: "rgb(abc 0 0)", expected: false },
        { text: `rgb(1${"0".repeat(400)} 0 0)`, expected: false },
        { text: "rgb(100% 0% 0%)", expected: true },
        { text: "rgba(1, 2, 3, 0.5)", expected: true },
        { text: "rgb(100%, 0%, 0%)", expected: true },
        { text: "rgb(1, 2%, 3)", expected: false },
        { text: "rgb(1, 2)", expected: false },
        { text: "rgb(.5 0 0 / .5)", expected: true },
        { text: "rgb(.5% 0% 0%)", expected: true },
        { text: "rgb(5. 0 0)", expected: false },
        { text: "rgb(. 0 0)", expected: false },
        { text: "rgb(255\n0\n0)", expected: true },
        { text: "rgb(255\u00a00 0)", expected: false },
        { text: "rgb(-1 0 0)", expected: false },
        { text: "rgb(+ 0 0)", expected: false },
        { text: "rgb(1a 0 0)", expected: false },
        { text: "rgb(1  2  3)", expected: true },
    ])("returns $expected for $text", ({ text, expected }) => {
        expect(isRgbColor(text)).toBe(expected);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isRgbColor("")).toBe(false);
        expect(isRgbColor("👨‍👩‍👧")).toBe(false);
        expect(isRgbColor("e\u0301")).toBe(false);
        expect(isRgbColor("مرحبا")).toBe(false);
        expect(isRgbColor("你好")).toBe(false);
        expect(isRgbColor("rgb(1\r\n2 3)")).toBe(true);
        expect(isRgbColor("\uD800")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isRgbColor(`rgb(${"1 ".repeat(50_000)})`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
