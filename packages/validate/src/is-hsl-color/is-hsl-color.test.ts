import { describe, expect, it } from "vitest";
import { isHslColor } from "./is-hsl-color.js";

describe("isHslColor", () => {
    it("matches every documented example", () => {
        expect(isHslColor("hsl(120, 50%, 40%)")).toBe(true);
        expect(isHslColor("hsl(120 50% 40% / 50%)")).toBe(true);
        expect(isHslColor("hsl(120 100% 50% / 0.5)")).toBe(true);
        expect(isHslColor("red")).toBe(false);
    });

    it.each([
        { text: "hsl(120 100% 50%)", expected: true },
        { text: "hsl(120 100% 50% / 1.5)", expected: false },
        { text: "hsl(120 100% 50% / 150%)", expected: false },
        { text: "hsl(120 100% 50% / )", expected: false },
        { text: "hsl(120 100% 50% / 0.5 0.5)", expected: false },
        { text: "hsl(120 100% 50% / 1 / 2)", expected: false },
        { text: "hsl(120 100%)", expected: false },
        { text: "hsla(120, 100%, 50%, 0.5)", expected: true },
        { text: "hsl(120,100%,50%,0.5,1)", expected: false },
        { text: "hsl(120,100%)", expected: false },
        { text: "hsl(120,,50%)", expected: false },
        { text: "hsl(120, 100%, 50 %)", expected: false },
        { text: "hsl(120, 100%, 50% / 1)", expected: false },
        { text: "hsl()", expected: false },
        { text: "rgb(120 100% 50%)", expected: false },
        { text: "hsl(120 100 50%)", expected: false },
        { text: "hsl(120 abc% 50%)", expected: false },
        { text: `hsl(120 1${"0".repeat(400)}% 50%)`, expected: false },
        { text: "hsl(120 100% 101%)", expected: false },
        { text: "hsl(1.5turn 100% 50%)", expected: true },
        { text: "hsla(120, 50%, 40%, 0.5)", expected: true },
        { text: "hsl(nope)", expected: false },
        { text: "hsl(.5turn 50% .5% / .5)", expected: true },
        { text: "hsl(5. 50% 50%)", expected: false },
        { text: "hsl(deg 50% 50%)", expected: false },
        { text: "hsl(120 50% 40% / 0.2)", expected: true },
        { text: " HSL(120, 50%, 40%) ", expected: true },
        { text: "hsl(10deg 50% 50%)", expected: true },
        { text: "hsl(10rad 50% 50%)", expected: true },
        { text: "hsl(10grad 50% 50%)", expected: true },
    ])("returns $expected for $text", ({ text, expected }) => {
        expect(isHslColor(text)).toBe(expected);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isHslColor("")).toBe(false);
        expect(isHslColor("👨‍👩‍👧")).toBe(false);
        expect(isHslColor("e\u0301")).toBe(false);
        expect(isHslColor("مرحبا")).toBe(false);
        expect(isHslColor("你好")).toBe(false);
        expect(isHslColor("hsl(120\r\n50% 40%)")).toBe(true);
        expect(isHslColor("\uD800")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isHslColor(`hsl(${"1 ".repeat(50_000)})`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
