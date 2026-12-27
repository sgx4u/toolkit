import { describe, expect, it } from "vitest";
import { interpolateAlongValues } from "./interpolate-along-values.js";

describe("interpolateAlongValues", () => {
    it.each([
        [0, 0],
        [0.25, 5],
        [0.75, 55],
        [1, 100],
        [1.5, 190],
        [-0.5, -10],
    ])("reads the list at %s", (amount, result) => {
        const values = Object.freeze([0, 10, 100]);

        expect(interpolateAlongValues({ values, amount })).toBe(result);
    });

    it("handles one value and none", () => {
        expect(interpolateAlongValues({ values: [7], amount: 0.5 })).toBe(7);
        expect(
            interpolateAlongValues({ values: [], amount: 0.5 }),
        ).toBeUndefined();
    });

    it.each([Number.NaN, Infinity, -Infinity])(
        "has no answer for an amount of %s",
        (amount) => {
            for (const values of [[7], [1, 1], [1, 2, 3]]) {
                expect(
                    interpolateAlongValues({ values, amount }),
                ).toBeUndefined();
            }
        },
    );
});
