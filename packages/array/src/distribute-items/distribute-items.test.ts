import { describe, expect, it } from "vitest";
import { distributeItems } from "./distribute-items.js";

/** Places each item on the lightest group, scanning every group. */
function bruteDistribute<Item>(
    array: readonly Item[],
    groupCount: number,
    weight: (item: Item) => number = () => 1,
): Item[][] {
    const groups: Item[][] = Array.from({ length: groupCount }, () => []);
    const totals = Array.from({ length: groupCount }, () => 0);
    for (const item of array) {
        let best = 0;
        for (let index = 1; index < groupCount; index += 1) {
            if ((totals[index] as number) < (totals[best] as number)) {
                best = index;
            }
        }
        (groups[best] as Item[]).push(item);
        totals[best] = (totals[best] as number) + weight(item);
    }

    return groups;
}

describe("distributeItems", () => {
    it("deals items out in turn when every item weighs 1", () => {
        expect(
            distributeItems({ array: [1, 2, 3, 4, 5], groupCount: 2 }),
        ).toEqual([
            [1, 3, 5],
            [2, 4],
        ]);
    });

    it("gives the next item to the lightest group", () => {
        expect(
            distributeItems({
                array: [{ n: 5 }, { n: 1 }, { n: 1 }],
                groupCount: 2,
                weight: "n",
            }),
        ).toEqual([[{ n: 5 }], [{ n: 1 }, { n: 1 }]]);
    });

    it("picks the first group on a tie", () => {
        expect(
            distributeItems({
                array: [2, 2, 2],
                groupCount: 2,
                weight: (item) => item,
            }),
        ).toEqual([[2, 2], [2]]);
    });

    it("returns groupCount empty arrays for an empty input", () => {
        expect(distributeItems({ array: [], groupCount: 3 })).toEqual([
            [],
            [],
            [],
        ]);
    });

    it("returns one group that holds every item", () => {
        expect(distributeItems({ array: [1, 2], groupCount: 1 })).toEqual([
            [1, 2],
        ]);
    });

    it("reads a weight from a function", () => {
        expect(
            distributeItems({
                array: [4, 1, 1, 1],
                groupCount: 2,
                weight: (item) => item,
            }),
        ).toEqual([[4], [1, 1, 1]]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2, 3];
        const groups = distributeItems({ array, groupCount: 2 });

        expect(array).toEqual([1, 2, 3]);
        expect(groups[0]).not.toBe(array);
    });

    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for groupCount %s",
        (groupCount) => {
            expect(() =>
                distributeItems({ array: [1, 2], groupCount }),
            ).toThrow(
                new RangeError(
                    `distributeItems: groupCount must be a positive integer, received ${groupCount}`,
                ),
            );
        },
    );

    it("throws when the call would create more than 1,000,000 groups", () => {
        expect(() =>
            distributeItems({ array: [1], groupCount: 1_000_001 }),
        ).toThrow(
            new RangeError(
                "distributeItems: the call would create more than 1000000 items",
            ),
        );
    });

    it("agrees with a linear scan on mixed weights", () => {
        const array = [9, 1, 8, 2, 7, 3, 6, 4, 5];
        expect(
            distributeItems({
                array,
                groupCount: 3,
                weight: (item) => item,
            }),
        ).toEqual(bruteDistribute(array, 3, (item) => item));
    });

    it.each([undefined, Number.NaN, -1])(
        "throws for an item that weighs %s",
        (weight) => {
            expect(() =>
                distributeItems({
                    array: [{ weight: 1 }, { weight }],
                    groupCount: 2,
                    weight: "weight",
                }),
            ).toThrow(
                new RangeError(
                    `distributeItems: weight of item 1 must be a number of 0 or more, received ${weight}`,
                ),
            );
        },
    );
});
