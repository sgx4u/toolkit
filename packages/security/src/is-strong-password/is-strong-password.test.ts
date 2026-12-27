import { describe, expect, it } from "vitest";
import { isStrongPassword } from "./is-strong-password.js";

describe("isStrongPassword", () => {
    it("matches every documented example", () => {
        expect(isStrongPassword("Abcdef1!")).toBe(true);
        expect(isStrongPassword("abcdef")).toBe(false);
        expect(
            isStrongPassword({
                text: "abcdefgh",
                requireUppercase: false,
                requireNumber: false,
                requireSymbol: false,
            }),
        ).toBe(true);
    });

    it.each([
        { text: "ABCDEFG1!", expected: false },
        { text: "abcdefg1!", expected: false },
        { text: "Abcdefgh!", expected: false },
        { text: "Abcdefg1h", expected: false },
        { text: "Abcdef1!", expected: true },
        { text: "Abcde1!", expected: false },
        { text: "Passwo\u0301rd1", expected: false },
        { text: "Password1\u200b", expected: false },
        { text: "Password1!", expected: true },
    ])("returns $expected for $text", ({ text, expected }) => {
        expect(isStrongPassword(text)).toBe(expected);
    });

    it.each([
        { options: { requireLowercase: false }, text: "ABCDEFG1!" },
        { options: { requireUppercase: false }, text: "abcdefg1!" },
        { options: { requireNumber: false }, text: "Abcdefgh!" },
        { options: { requireSymbol: false }, text: "Abcdefg1h" },
    ])("skips a requirement that is turned off", ({ options, text }) => {
        expect(isStrongPassword({ text, ...options })).toBe(true);
    });

    it("clamps the minimum length", () => {
        expect(
            isStrongPassword({
                text: "Aa1!",
                minimumLength: -1,
                requireLowercase: true,
            }),
        ).toBe(true);
        expect(isStrongPassword({ text: "Aa1!", minimumLength: 2.9 })).toBe(
            true,
        );
        expect(
            isStrongPassword({ text: "Aa1!", minimumLength: Number.NaN }),
        ).toBe(true);
        expect(isStrongPassword({ text: "Aa1!", minimumLength: 5 })).toBe(
            false,
        );
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isStrongPassword("")).toBe(false);
        expect(isStrongPassword("👨‍👩‍👧")).toBe(false);
        expect(isStrongPassword("e\u0301")).toBe(false);
        expect(isStrongPassword("مرحبا")).toBe(false);
        expect(isStrongPassword("你好")).toBe(false);
        expect(isStrongPassword("Abcdef1!\r\n")).toBe(true);
        expect(isStrongPassword("\uD800Abcdef1!")).toBe(true);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "Abcdef1!",
            minimumLength: 8,
        });
        expect(isStrongPassword(input)).toBe(true);
        expect(input).toEqual({ text: "Abcdef1!", minimumLength: 8 });
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isStrongPassword("a".repeat(100_000))).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
