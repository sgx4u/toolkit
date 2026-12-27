import { describe, expect, it } from "vitest";
import { getSum } from "./get-sum.js";

describe("getSum", () => {
    it("adds the numbers of a bare array", () => {
        expect(getSum([1, 2, 3])).toBe(6);
        expect(getSum([-1, 1.5, 2.5])).toBe(3);
    });

    it("accepts an arguments object", () => {
        expect(getSum({ array: [1, 2, 3] })).toBe(6);
    });

    it("returns 0 for an empty array", () => {
        expect(getSum([])).toBe(0);
        expect(getSum({ array: [], by: "n" })).toBe(0);
    });

    it("returns the only item of a one-item array", () => {
        expect(getSum([7])).toBe(7);
    });

    it("reads each number through a property key", () => {
        expect(getSum({ array: [{ n: 1 }, { n: 2 }], by: "n" })).toBe(3);
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getSum({
                array: ["a", "bb", "ccc"],
                by: (item, index, array) =>
                    item.length * (index + array.length),
            }),
        ).toBe(1 * 3 + 2 * 4 + 3 * 5);
    });

    it("adds in order with plain floating-point arithmetic", () => {
        expect(getSum([0.1, 0.2])).toBe(0.1 + 0.2);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getSum(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getSum(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            getSum({ array: ["1", "2"] });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("does not compile for a key that does not hold a number", () => {
        const items = [
            { n: 1, text: "5", at: new Date(), maybe: 1 as number | undefined },
        ];
        const compileOnly = (): void => {
            getSum({ array: items, by: "n" });
            getSum({
                array: [
                    [1, 2],
                    [3, 4],
                ],
                by: 1,
            });
            getSum({ array: [["a", 2] as [string, number]], by: 1 });
            getSum({ array: [{ n: 1 } as Record<string, number>], by: "n" });
            // @ts-expect-error -- `text` is not a number
            getSum({ array: items, by: "text" });
            // @ts-expect-error -- `at` is a Date
            getSum({ array: items, by: "at" });
            // @ts-expect-error -- `maybe` can be undefined
            getSum({ array: items, by: "maybe" });
            // @ts-expect-error -- no item has `typo`
            getSum({ array: items, by: "typo" });
            // @ts-expect-error -- the first place holds text
            getSum({ array: [["a", 2] as [string, number]], by: 0 });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("takes a function from a generic caller", () => {
        function total<Item extends { n: number }>(items: Item[]): number {
            return getSum({ array: items, by: (item) => item.n });
        }

        expect(total([{ n: 1 }, { n: 2 }])).toBe(3);
    });
});
