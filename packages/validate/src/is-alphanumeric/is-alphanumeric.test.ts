import { describe, expect, it } from "vitest";
import { isAlphanumeric } from "./is-alphanumeric.js";

describe("isAlphanumeric", () => {
    it("matches every documented example", () => {
        expect(isAlphanumeric("abc123")).toBe(true);
        expect(isAlphanumeric("")).toBe(false);
        expect(isAlphanumeric({ text: "abc123", locale: "ascii" })).toBe(true);
        expect(isAlphanumeric({ text: "١٢٣", locale: "ar" })).toBe(true);
    });

    it("matches the ascii locale without case", () => {
        for (const locale of ["ASCII", "Ascii"]) {
            expect(isAlphanumeric({ text: "abc123", locale })).toBe(true);
            expect(isAlphanumeric({ text: "ä1", locale })).toBe(false);
        }
    });

    it("allows letters and digits", () => {
        expect(isAlphanumeric("ab c")).toBe(false);
        expect(isAlphanumeric({ text: "ä1", locale: "ascii" })).toBe(false);
        expect(isAlphanumeric({ text: "abc123", locale: "en" })).toBe(true);
        expect(isAlphanumeric({ text: "コーヒー", locale: "ja" })).toBe(true);
        expect(isAlphanumeric({ text: "hello", locale: "ja" })).toBe(false);
        expect(isAlphanumeric({ text: "привет", locale: "en" })).toBe(false);
    });

    it("ignores a malformed locale", () => {
        expect(isAlphanumeric({ text: "a1", locale: "en_US" })).toBe(true);
        expect(isAlphanumeric({ text: "a", locale: "" })).toBe(true);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isAlphanumeric("")).toBe(false);
        expect(isAlphanumeric("👨‍👩‍👧")).toBe(false);
        expect(isAlphanumeric("e\u0301")).toBe(true);
        expect(isAlphanumeric("مرحبا")).toBe(true);
        expect(isAlphanumeric("你好")).toBe(true);
        expect(isAlphanumeric("a\r\n1")).toBe(false);
        expect(isAlphanumeric("\uD800")).toBe(false);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "abc123", locale: "en" });
        expect(isAlphanumeric(input)).toBe(true);
        expect(input).toEqual({ text: "abc123", locale: "en" });
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isAlphanumeric(`${"a".repeat(100_000)}!`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
