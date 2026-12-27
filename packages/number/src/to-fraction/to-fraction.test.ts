import { describe, expect, it } from "vitest";
import { toFraction } from "./to-fraction.js";

describe("toFraction", () => {
    it.each([
        [0.75, 3, 4],
        [-0.5, -1, 2],
        [1 / 3, 1, 3],
        [0, 0, 1],
        [-1e-9, 0, 1],
        [5, 5, 1],
        [0.1, 1, 10],
    ])("writes %s", (value, numerator, denominator) => {
        expect(toFraction(value)).toEqual({ numerator, denominator });
    });

    it("limits the denominator", () => {
        expect(toFraction({ value: Math.PI, maximumDenominator: 10 })).toEqual({
            numerator: 22,
            denominator: 7,
        });
        expect(toFraction({ value: 0.4, maximumDenominator: 1 })).toEqual({
            numerator: 0,
            denominator: 1,
        });
    });

    it("takes the closest fraction between two convergents", () => {
        expect(toFraction({ value: Math.PI, maximumDenominator: 100 })).toEqual(
            { numerator: 311, denominator: 99 },
        );
    });

    it("ends for the largest denominator", () => {
        const maximumDenominator = Number.MAX_SAFE_INTEGER;
        const { numerator, denominator } = toFraction({
            value: (1 + Math.sqrt(5)) / 2,
            maximumDenominator,
        })!;

        expect(numerator / denominator).toBe((1 + Math.sqrt(5)) / 2);
    });

    it("has no answer for bad input", () => {
        expect(toFraction(Number.NaN)).toBeUndefined();
        expect(toFraction(1e300)).toBeUndefined();
        expect(toFraction({ value: 1, maximumDenominator: 0 })).toBeUndefined();
    });

    it("stops at the first fraction that is the number", () => {
        expect(
            toFraction({
                value: 0.7,
                maximumDenominator: Number.MAX_SAFE_INTEGER,
            }),
        ).toEqual({ numerator: 7, denominator: 10 });
    });

    it("has no answer for a denominator limit with a fraction", () => {
        expect(
            toFraction({ value: 0.5, maximumDenominator: 2.5 }),
        ).toBeUndefined();
    });
});
