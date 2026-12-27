import { describe, expect, it } from "vitest";
import { maskPhoneNumber } from "./mask-phone-number.js";

describe("maskPhoneNumber", () => {
    it("keeps separators and the last digits", () => {
        expect(maskPhoneNumber("+1 202-555-0147")).toBe("+* ***-***-0147");
        expect(maskPhoneNumber("no digits")).toBeUndefined();
        expect(maskPhoneNumber("")).toBeUndefined();
        expect(maskPhoneNumber("555-0147")).toBe("***-0147");
    });

    it("masks a number no longer than the visible part whole", () => {
        expect(maskPhoneNumber("1234")).toBe("****");
        expect(maskPhoneNumber("12-3")).toBe("**-*");
        expect(maskPhoneNumber("12345")).toBe("*2345");
    });

    it("reads the options", () => {
        expect(
            maskPhoneNumber({ text: "555-0147", unmaskedEndLength: 2 }),
        ).toBe("***-**47");
        expect(maskPhoneNumber({ text: "555-0147", maskCharacter: "#" })).toBe(
            "###-0147",
        );
        expect(maskPhoneNumber({ text: "5550147", unmaskedEndLength: 0 })).toBe(
            "*******",
        );
    });

    it("clamps a negative, fractional or NaN visible length", () => {
        expect(
            maskPhoneNumber({ text: "5550147", unmaskedEndLength: -1 }),
        ).toBe("*******");
        expect(
            maskPhoneNumber({ text: "5550147", unmaskedEndLength: 4.9 }),
        ).toBe("***0147");
        expect(
            maskPhoneNumber({
                text: "5550147",
                unmaskedEndLength: Number.NaN,
            }),
        ).toBe("*******");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "555-0147" });
        expect(maskPhoneNumber(input)).toBe("***-0147");
        expect(input).toEqual({ text: "555-0147" });
    });

    it("finishes a long input quickly", () => {
        const text = "5".repeat(100_000);
        const started = Date.now();
        expect(maskPhoneNumber(text)?.endsWith("5555")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
