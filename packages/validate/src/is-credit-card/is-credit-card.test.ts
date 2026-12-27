import { describe, expect, it } from "vitest";
import { isCreditCard } from "./is-credit-card.js";

describe("isCreditCard", () => {
    it("accepts the Visa test number", () => {
        expect(isCreditCard("4242424242424242")).toBe(true);
        expect(isCreditCard("4242-4242-4242-4242")).toBe(true);
        expect(isCreditCard("4242 4242 4242 4242")).toBe(true);
        expect(isCreditCard("4242424242424243")).toBe(false);
        expect(isCreditCard("4242 4242 4242 4241")).toBe(false);
    });

    it("accepts a Luhn number from an issuer with no length rule", () => {
        expect(isCreditCard("3530111333300000")).toBe(true);
    });

    it.each([
        { value: "4000000000000002", expected: true },
        { value: "4000000000006", expected: true },
        { value: "4000000000000000006", expected: true },
        { value: "5100000000000008", expected: true },
        { value: "5555555555554444", expected: true },
        { value: "2221000000000009", expected: true },
        { value: "340000000000009", expected: true },
        { value: "3400000000000000", expected: false },
        { value: "6011000000000004", expected: true },
        { value: "6500000000000002", expected: true },
        { value: "6440000000000005", expected: true },
        { value: "60110000000000001", expected: true },
        { value: "6011000000000000001", expected: true },
        { value: "644000000000000005", expected: true },
        { value: "6500000000000000003", expected: true },
        { value: "601100000000001", expected: false },
        { value: "60110000000000000004", expected: false },
        { value: "6200000000000005", expected: true },
        { value: "6200000000000000000", expected: true },
        { value: "123", expected: false },
        { value: "", expected: false },
        { value: "4242 4242 4242 424a", expected: false },
        { value: "40000000000006", expected: false },
        { value: "370000000000000", expected: false },
        { value: "2721000000000000", expected: false },
        { value: "6490000000000000", expected: false },
        { value: "620000000000005", expected: false },
    ])("returns $expected for $value", ({ value, expected }) => {
        expect(isCreditCard(value)).toBe(expected);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isCreditCard(input)).toBe(expected);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isCreditCard("4".repeat(100_000))).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
