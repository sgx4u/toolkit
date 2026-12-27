import { describe, expect, it } from "vitest";
import { getWeightedMean } from "./get-weighted-mean.js";

describe("getWeightedMean", () => {
    it("averages numbers with the given weights", () => {
        expect(
            getWeightedMean({ array: [1, 2, 3], weight: (item) => item }),
        ).toBe(14 / 6);
        expect(
            getWeightedMean({
                array: [10, 20],
                value: (item) => item,
                weight: (item) => (item === 10 ? 1 : 3),
            }),
        ).toBe(17.5);
    });

    it("reads value and weight from property keys", () => {
        expect(
            getWeightedMean({
                array: [
                    { n: 10, w: 1 },
                    { n: 20, w: 3 },
                ],
                value: "n",
                weight: "w",
            }),
        ).toBe(17.5);
    });

    it("lets a weight of 0 leave the mean unchanged", () => {
        expect(
            getWeightedMean({
                array: [10, 100],
                weight: (item) => (item === 10 ? 1 : 0),
            }),
        ).toBe(10);
    });

    it("returns undefined when the weights add up to 0 or the array is empty", () => {
        expect(
            getWeightedMean({ array: [1, 2], weight: () => 0 }),
        ).toBeUndefined();
        expect(getWeightedMean({ array: [], weight: () => 1 })).toBeUndefined();
    });

    it("matches a brute-force weighted sum", () => {
        const array = [
            { n: 2, w: 1 },
            { n: 4, w: 3 },
            { n: 8, w: 2 },
        ];
        const total = array.reduce((sum, item) => sum + item.n * item.w, 0);
        const weights = array.reduce((sum, item) => sum + item.w, 0);

        expect(getWeightedMean({ array, value: "n", weight: "w" })).toBe(
            total / weights,
        );
    });

    it("does not compile for an array that is not numbers without value", () => {
        /** Holds calls that only need to type check. */
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `value`
            getWeightedMean({ array: [{ n: 1, w: 1 }], weight: "w" });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getWeightedMean({ array, weight: () => 1 });

        expect(array).toEqual([3, 1, 2]);
    });

    it.each([-1, Number.NaN, Infinity, -Infinity])(
        "throws RangeError for weight %s",
        (weight) => {
            expect(() =>
                getWeightedMean({ array: [1, 2], weight: () => weight }),
            ).toThrow(
                new RangeError(
                    `getWeightedMean: each weight must be a finite number of at least 0, received ${weight}`,
                ),
            );
        },
    );

    it("does not compile for a key that does not hold a number", () => {
        const items = [{ n: 1, at: new Date() }];
        const compileOnly = (): void => {
            // @ts-expect-error -- `weight` must name a number
            getWeightedMean({ array: items, value: "n", weight: "at" });
            // @ts-expect-error -- `value` must name a number
            getWeightedMean({ array: items, value: "typo", weight: "n" });
            // @ts-expect-error -- a number has no number properties
            getWeightedMean({ array: [1], weight: "toFixed" });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("skips the value of an item with weight 0", () => {
        expect(
            getWeightedMean({
                array: [
                    { value: Number.NaN, weight: 0 },
                    { value: 4, weight: 2 },
                ],
                value: "value",
                weight: "weight",
            }),
        ).toBe(4);
    });
});
