import { describe, expect, it } from "vitest";
import { isNumericString } from "./is-numeric-string.js";

describe("isNumericString", () => {
    it("matches every documented example", () => {
        expect(isNumericString("42")).toBe(true);
        expect(isNumericString("")).toBe(false);
        expect(isNumericString("-1")).toBe(false);
        expect(isNumericString({ text: "-1", allowSign: true })).toBe(true);
        expect(isNumericString({ text: "1.5", allowDecimal: true })).toBe(true);
    });

    it("rejects a trailing point and a second point", () => {
        expect(isNumericString({ text: "1.", allowDecimal: true })).toBe(false);
        expect(isNumericString({ text: "1.2.3", allowDecimal: true })).toBe(
            false,
        );
        expect(isNumericString({ text: "+1", allowSign: true })).toBe(true);
        expect(isNumericString({ text: ".5", allowDecimal: true })).toBe(false);
        expect(isNumericString("00")).toBe(true);
    });

    it("covers emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isNumericString("👨‍👩‍👧")).toBe(false);
        expect(isNumericString("e\u0301")).toBe(false);
        expect(isNumericString("مرحبا")).toBe(false);
        expect(isNumericString("你好")).toBe(false);
        expect(isNumericString("1\r\n")).toBe(false);
        expect(isNumericString("\uD800")).toBe(false);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "-1.5",
            allowSign: true,
            allowDecimal: true,
        });
        expect(isNumericString(input)).toBe(true);
        expect(input).toEqual({
            text: "-1.5",
            allowSign: true,
            allowDecimal: true,
        });
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isNumericString(`${"1".repeat(100_000)}a`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
