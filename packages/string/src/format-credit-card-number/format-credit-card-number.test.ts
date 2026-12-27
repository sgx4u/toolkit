import { describe, expect, it } from "vitest";
import { formatCreditCardNumber } from "./format-credit-card-number.js";

describe("formatCreditCardNumber", () => {
    it("groups digits as the card prints them", () => {
        expect(formatCreditCardNumber("4242424242424242")).toBe(
            "4242 4242 4242 4242",
        );
        expect(formatCreditCardNumber("378282246310005")).toBe(
            "3782 822463 10005",
        );
        expect(formatCreditCardNumber("3782-8224-6310-005")).toBe(
            "3782 822463 10005",
        );
        expect(formatCreditCardNumber("30569309025904")).toBe(
            "3056 930902 5904",
        );
        expect(formatCreditCardNumber("36111111111111")).toBe(
            "3611 111111 1111",
        );
        expect(formatCreditCardNumber("38111111111111")).toBe(
            "3811 111111 1111",
        );
        expect(formatCreditCardNumber("341111111111111")).toBe(
            "3411 111111 11111",
        );
        expect(formatCreditCardNumber("6011111111111117")).toBe(
            "6011 1111 1111 1117",
        );
        expect(formatCreditCardNumber("4111111111111111111")).toBe(
            "4111 1111 1111 1111 111",
        );
    });

    it("returns undefined when there are no digits or too many", () => {
        expect(formatCreditCardNumber("no")).toBeUndefined();
        expect(formatCreditCardNumber("")).toBeUndefined();
        expect(formatCreditCardNumber("👨‍👩‍👧")).toBeUndefined();
        expect(formatCreditCardNumber("e\u0301")).toBeUndefined();
        expect(formatCreditCardNumber("1".repeat(20))).toBeUndefined();
        expect(formatCreditCardNumber("\uD800")).toBeUndefined();
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(formatCreditCardNumber("x".repeat(100_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
