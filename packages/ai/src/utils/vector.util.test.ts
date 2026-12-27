import { describe, expect, it } from "vitest";
import {
    assertSameLength,
    getLength,
    getSimilarityToUnit,
    toUnitVector,
} from "./vector.util.js";

describe("vector util", () => {
    it("measures a length without overflow or underflow", () => {
        expect(getLength([3, 4])).toBe(5);
        expect(getLength([3e200, 4e200])).toBeCloseTo(5e200, -190);
        expect(getLength([3e-200, 4e-200]) / 1e-200).toBeCloseTo(5, 10);
        expect(getLength([0, 0])).toBe(0);
        expect(getLength([Number.NaN, 0])).toBeNaN();
        expect(getLength([Number.POSITIVE_INFINITY])).toBe(
            Number.POSITIVE_INFINITY,
        );
    });

    it("scales huge vectors to length 1", () => {
        expect(Array.from(toUnitVector("f", [1e200, 0]))).toEqual([1, 0]);
        expect(
            getSimilarityToUnit("f", toUnitVector("f", [1, 0]), [1e200, 0]),
        ).toBe(1);
    });

    it("names the function in its errors", () => {
        expect(() => assertSameLength("f", 2, 3)).toThrow(
            new RangeError(
                "f: vectors must have the same length, received 2 and 3",
            ),
        );
        expect(() => toUnitVector("f", [Number.NaN])).toThrow(
            new RangeError("f: vector must hold finite numbers, received NaN"),
        );
    });
});
