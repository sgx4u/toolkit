import { describe, expect, it } from "vitest";
import { getPercentile } from "./get-percentile.js";

describe("getPercentile", () => {
    it("interpolates between the surrounding numbers by default", () => {
        const array = [4, 1, 3, 2];

        expect(getPercentile({ array, percentile: 50 })).toBe(2.5);
        expect(getPercentile({ array, percentile: 25 })).toBe(1.75);
        expect(getPercentile({ array, percentile: 75 })).toBe(3.25);
    });

    it("interpolates when method is linear", () => {
        expect(
            getPercentile({
                array: [1, 2, 3, 4],
                percentile: 50,
                method: "linear",
            }),
        ).toBe(2.5);
    });

    it("takes the number at the rounded rank for nearest", () => {
        const array = [1, 2, 3, 4];

        expect(
            getPercentile({ array, percentile: 50, method: "nearest" }),
        ).toBe(3);
        expect(
            getPercentile({ array, percentile: 30, method: "nearest" }),
        ).toBe(2);
        expect(
            getPercentile({ array, percentile: 10, method: "nearest" }),
        ).toBe(1);
    });

    it("returns the smallest at 0 and the largest at 100", () => {
        const array = [5, 9, 1, 7];

        expect(getPercentile({ array, percentile: 0 })).toBe(1);
        expect(getPercentile({ array, percentile: 100 })).toBe(9);
        expect(getPercentile({ array, percentile: 0, method: "nearest" })).toBe(
            1,
        );
        expect(
            getPercentile({ array, percentile: 100, method: "nearest" }),
        ).toBe(9);
    });

    it("returns a number of the array when the rank is whole", () => {
        expect(
            getPercentile({ array: [10, 20, 30, 40, 50], percentile: 50 }),
        ).toBe(30);
        expect(
            getPercentile({
                array: Array.from({ length: 11 }, (_, i) => i),
                percentile: 10,
            }),
        ).toBe(1);
    });

    it("returns the only item for every percentile", () => {
        expect(getPercentile({ array: [9], percentile: 0 })).toBe(9);
        expect(getPercentile({ array: [9], percentile: 37 })).toBe(9);
        expect(
            getPercentile({ array: [9], percentile: 100, method: "nearest" }),
        ).toBe(9);
    });

    it("returns undefined for an empty array", () => {
        expect(getPercentile({ array: [], percentile: 50 })).toBeUndefined();
    });

    it("throws RangeError for a percentile outside 0 through 100", () => {
        for (const percentile of [-0.001, 100.001, -1, 101]) {
            expect(() => getPercentile({ array: [1, 2], percentile })).toThrow(
                new RangeError(
                    `getPercentile: percentile must be a number from 0 through 100, received ${percentile}`,
                ),
            );
        }
    });

    it("checks the percentile before looking at an empty array", () => {
        expect(() => getPercentile({ array: [], percentile: 101 })).toThrow(
            RangeError,
        );
    });

    it("reads each number through a property key", () => {
        expect(
            getPercentile({
                array: [{ n: 4 }, { n: 1 }, { n: 3 }, { n: 2 }],
                percentile: 50,
                by: "n",
            }),
        ).toBe(2.5);
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getPercentile({
                array: ["ccc", "a", "bb", "dddd"],
                percentile: 50,
                by: (item, index, array) => item.length + index - array.length,
            }),
        ).toBe(-0.5);
    });

    it("sorts numerically and keeps equal numbers", () => {
        expect(getPercentile({ array: [10, 9, 100], percentile: 50 })).toBe(10);
        expect(getPercentile({ array: [2, 2, 2, 2], percentile: 33 })).toBe(2);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getPercentile({ array, percentile: 50 });

        expect(array).toEqual([3, 1, 2]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getPercentile({ array: ["1", "2"], percentile: 50 });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
