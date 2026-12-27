import { describe, expect, it } from "vitest";
import { resolveRandom } from "../utils/random.util.js";
import { groupLinkedItems } from "./group-linked-items.js";

/** Groups lists of keys and returns the indexes in each group. */
function getGroupIndexes(keyLists: readonly (readonly unknown[])[]) {
    return groupLinkedItems({
        array: keyLists.map((_, index) => index),
        keys: (index) => keyLists[index] as readonly unknown[],
    });
}

/** A slow reference: joins two groups that share a key until none do. */
function getReferenceGroups(keyLists: readonly (readonly unknown[])[]) {
    const groups = keyLists.map((keys, index) => ({ keys, indexes: [index] }));
    for (let left = 0; left < groups.length; left += 1) {
        for (let right = left + 1; right < groups.length; right += 1) {
            const first = groups[left]!;
            const second = groups[right]!;
            if (!first.keys.some((key) => second.keys.includes(key))) continue;

            groups.splice(right, 1);
            groups[left] = {
                keys: [...first.keys, ...second.keys],
                indexes: [...first.indexes, ...second.indexes].sort(
                    (a, b) => a - b,
                ),
            };
            right = left;
        }
    }

    return groups.map(({ indexes }) => indexes);
}

describe("groupLinkedItems", () => {
    it("groups items linked through another item", () => {
        expect(getGroupIndexes([["a"], ["x"], ["a", "b"], ["b"]])).toEqual([
            [0, 2, 3],
            [1],
        ]);
    });

    it("merges two groups that a later item links", () => {
        expect(getGroupIndexes([["a"], ["b"], ["c"], ["b", "a"]])).toEqual([
            [0, 1, 3],
            [2],
        ]);
    });

    it("links nothing through null, undefined or no keys", () => {
        expect(
            getGroupIndexes([[null], [null], [undefined], [undefined], [], []]),
        ).toEqual([[0], [1], [2], [3], [4], [5]]);
    });

    it("compares keys with SameValueZero", () => {
        expect(
            getGroupIndexes([[""], [""], [1], ["1"], [Number.NaN, 0], [-0]]),
        ).toEqual([[0, 1], [2], [3], [4, 5]]);
    });

    it("keeps an item with a repeated key once", () => {
        expect(getGroupIndexes([["a", "a"], ["a"]])).toEqual([[0, 1]]);
    });

    it("gives the same groups as comparing every pair", () => {
        const random = resolveRandom({ seed: 7 });
        for (let run = 0; run < 200; run += 1) {
            const keyLists = Array.from({ length: 12 }, () =>
                Array.from({ length: Math.floor(random() * 3) }, () =>
                    Math.floor(random() * 14),
                ),
            );

            expect(getGroupIndexes(keyLists)).toEqual(
                getReferenceGroups(keyLists),
            );
        }
    });

    it("handles a chain of 100,000 items in either direction", () => {
        const array = Array.from({ length: 100_000 }, (_, index) => index);

        expect(
            groupLinkedItems({ array, keys: (item) => [item, item + 1] }),
        ).toEqual([array]);
        expect(
            groupLinkedItems({
                array: [...array].reverse(),
                keys: (item) => [item, item + 1],
            }),
        ).toHaveLength(1);
    });

    it("returns no groups for an empty array", () => {
        expect(getGroupIndexes([])).toEqual([]);
    });
});
