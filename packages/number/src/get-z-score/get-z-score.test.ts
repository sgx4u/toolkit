import { describe, expect, it } from "vitest";
import { getZScore } from "./get-z-score.js";

describe("getZScore", () => {
    it("counts deviations from the mean", () => {
        const array = Object.freeze([1, 2, 3]);

        expect(getZScore({ array, value: 4 })).toBe(2);
        expect(getZScore({ array, value: 2 })).toBe(0);
        expect(getZScore({ array, value: 0 })).toBe(-2);
    });

    it("uses the population deviation with sample false", () => {
        expect(
            getZScore({
                array: [2, 4, 4, 4, 5, 5, 7, 9],
                value: 9,
                sample: false,
            }),
        ).toBe(2);
    });

    it("reads each number through by", () => {
        const array = [{ n: 1 }, { n: 2 }, { n: 3 }];

        expect(getZScore({ array, by: "n", value: 3 })).toBe(1);
    });

    it.each([[[]], [[5]], [[5, 5, 5]]])("has no score for %j", (array) => {
        expect(getZScore({ array, value: 1 })).toBeUndefined();
    });
});
