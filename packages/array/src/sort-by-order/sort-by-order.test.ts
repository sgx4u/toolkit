import { describe, expect, it } from "vitest";
import { sortByOrder } from "./sort-by-order.js";

describe("sortByOrder", () => {
    it("follows the order and keeps equal keys in input order", () => {
        const array = [
            { id: 1, level: "low" },
            { id: 2, level: "urgent" },
            { id: 3, level: "high" },
            { id: 4, level: "urgent" },
        ];
        const order = ["urgent", "high", "low"];

        expect(
            sortByOrder({ array, order, by: "level" }).map(({ id }) => id),
        ).toEqual([2, 4, 3, 1]);
        expect(
            sortByOrder({ array, order, by: (item) => item.level }).map(
                ({ id }) => id,
            ),
        ).toEqual([2, 4, 3, 1]);
    });

    it("sorts the items themselves without by", () => {
        expect(
            sortByOrder({
                array: ["S", "XL", "M", "S"],
                order: ["S", "M", "L"],
            }),
        ).toEqual(["S", "S", "M", "XL"]);
    });

    it("puts unlisted items last or first, in input order", () => {
        const array = [9, 2, 8, 1];

        expect(sortByOrder({ array, order: [1, 2] })).toEqual([1, 2, 9, 8]);
        expect(
            sortByOrder({ array, order: [1, 2], unlisted: "first" }),
        ).toEqual([9, 8, 1, 2]);
    });

    it("uses the first place of a repeated key", () => {
        expect(sortByOrder({ array: [2, 1], order: [1, 2, 1] })).toEqual([
            1, 2,
        ]);
    });

    it("keeps 1 and the text 1 apart", () => {
        expect(
            sortByOrder<string | number>({ array: ["1", 1], order: [1] }),
        ).toEqual([1, "1"]);
    });

    it("returns a copy for an empty order and an empty array for none", () => {
        const array = [3, 1, 2];
        const result = sortByOrder({ array, order: [] });

        expect(result).toEqual([3, 1, 2]);
        expect(result).not.toBe(array);
        expect(sortByOrder({ array: [], order: [1] })).toEqual([]);
    });

    it("does not mutate the input", () => {
        const array = [2, 1];
        const order = [1, 2];
        sortByOrder({ array, order });

        expect(array).toEqual([2, 1]);
        expect(order).toEqual([1, 2]);
    });
});

describe("sortByOrder types", () => {
    it("needs by when the items are not the keys", () => {
        const array = [{ level: "low" }, { level: "high" }];

        // @ts-expect-error -- objects never match text keys, so `by` is required.
        expect(sortByOrder({ array, order: ["high", "low"] })).toEqual(array);
    });
});
