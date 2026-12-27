import { describe, expect, it } from "vitest";
import {
    assertCount,
    assertNonNegativeInteger,
    assertPositiveInteger,
    assertWeights,
} from "./assert.util.js";

describe("assert util", () => {
    it("takes counts of at least 1 and Infinity", () => {
        for (const value of [1, 7, Number.POSITIVE_INFINITY]) {
            expect(() =>
                assertCount({ functionName: "f", name: "n", value }),
            ).not.toThrow();
        }
        for (const value of [0, -1, 1.5, Number.NaN]) {
            expect(() =>
                assertCount({ functionName: "f", name: "n", value }),
            ).toThrow(RangeError);
        }
    });

    it("takes whole numbers of at least 1 or of at least 0", () => {
        const settings = { functionName: "f", name: "n" };
        for (const value of [1, 7]) {
            expect(() =>
                assertPositiveInteger({ ...settings, value }),
            ).not.toThrow();
        }
        for (const value of [0, -1, 1.5, Number.NaN, Infinity]) {
            expect(() => assertPositiveInteger({ ...settings, value })).toThrow(
                new RangeError(
                    `f: n must be a positive integer, received ${value}`,
                ),
            );
        }
        for (const value of [0, 7]) {
            expect(() =>
                assertNonNegativeInteger({ ...settings, value }),
            ).not.toThrow();
        }
        for (const value of [-1, 1.5, Number.NaN, Infinity]) {
            expect(() =>
                assertNonNegativeInteger({ ...settings, value }),
            ).toThrow(
                new RangeError(
                    `f: n must be a non-negative integer, received ${value}`,
                ),
            );
        }
    });

    it("sums usable weights and refuses the rest", () => {
        expect(
            assertWeights({ functionName: "f", weights: [1, 2], length: 2 }),
        ).toBe(3);
        for (const weights of [[1], [1, -1], [0, 0], [1, Number.NaN]]) {
            expect(() =>
                assertWeights({ functionName: "f", weights, length: 2 }),
            ).toThrow(RangeError);
        }
    });
});
