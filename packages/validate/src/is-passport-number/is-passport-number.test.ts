import { describe, expect, it } from "vitest";
import { isPassportNumber } from "./is-passport-number.js";

describe("isPassportNumber", () => {
    it("matches known country shapes", () => {
        expect(isPassportNumber({ text: "K1234567", country: "IN" })).toBe(
            true,
        );
        expect(isPassportNumber({ text: "K-1234567", country: "in" })).toBe(
            true,
        );
        expect(isPassportNumber({ text: "123456789", country: "US" })).toBe(
            true,
        );
        expect(isPassportNumber({ text: "AP1234567", country: "AT" })).toBe(
            true,
        );
        expect(isPassportNumber({ text: "C01X00T47", country: "DE" })).toBe(
            true,
        );
        expect(isPassportNumber({ text: "12", country: "US" })).toBe(false);
        expect(isPassportNumber({ text: "K1234567", country: "ZZ" })).toBe(
            false,
        );
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(
            isPassportNumber({ text: "A".repeat(100_000), country: "IN" }),
        ).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
