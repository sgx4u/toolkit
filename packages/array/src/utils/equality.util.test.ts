import { describe, expect, it } from "vitest";
import type { EqualsType } from "../types/equals.type.js";
import { applyArrayPatch } from "../apply-array-patch/apply-array-patch.js";
import { countOccurrences } from "../count-occurrences/count-occurrences.js";
import { diffArraySequence } from "../diff-array-sequence/diff-array-sequence.js";
import { diffArrays } from "../diff-arrays/diff-arrays.js";
import { diffArraysByKey } from "../diff-arrays-by-key/diff-arrays-by-key.js";
import { findDuplicateIndexes } from "../find-duplicate-indexes/find-duplicate-indexes.js";
import { findDuplicateItems } from "../find-duplicate-items/find-duplicate-items.js";
import { getDifference } from "../get-difference/get-difference.js";
import { getIndexOf } from "../get-index-of/get-index-of.js";
import { getIntersection } from "../get-intersection/get-intersection.js";
import { getLastIndexOf } from "../get-last-index-of/get-last-index-of.js";
import { getLongestCommonPrefix } from "../get-longest-common-prefix/get-longest-common-prefix.js";
import { getLongestCommonSubsequence } from "../get-longest-common-subsequence/get-longest-common-subsequence.js";
import { getLongestCommonSuffix } from "../get-longest-common-suffix/get-longest-common-suffix.js";
import { getSymmetricDifference } from "../get-symmetric-difference/get-symmetric-difference.js";
import { getUnion } from "../get-union/get-union.js";
import { getUniqueItems } from "../get-unique-items/get-unique-items.js";
import { isDisjoint } from "../is-disjoint/is-disjoint.js";
import { isEqualArray } from "../is-equal-array/is-equal-array.js";
import { isPermutationOf } from "../is-permutation-of/is-permutation-of.js";
import { isSubset } from "../is-subset/is-subset.js";
import { isSuperset } from "../is-superset/is-superset.js";
import { isUnique } from "../is-unique/is-unique.js";
import { removeItems } from "../remove-items/remove-items.js";
import { replaceItem } from "../replace-item/replace-item.js";
import { toggleItem } from "../toggle-item/toggle-item.js";
import { withoutValues } from "../without-values/without-values.js";

/** An item tagged with its place when the inputs are read in argument order. */
type TaggedType = { order: number; value: number };

/**
 * Tags values in argument order: every item of the first input, then every
 * item of the next, so a lower `order` means an earlier input or index.
 */
function tagInputs(...inputs: number[][]): TaggedType[][] {
    let order = 0;
    return inputs.map((values) =>
        values.map((value) => {
            order += 1;
            return { order, value };
        }),
    );
}

/** An `equals` that records the `order` of each side it receives. */
function recordingEquals(): {
    equals: EqualsType<TaggedType>;
    calls: [number, number][];
} {
    const calls: [number, number][] = [];
    return {
        calls,
        equals: ({ left, right }) => {
            calls.push([left.order, right.order]);
            return left.value === right.value;
        },
    };
}

const twoInputCalls: [
    string,
    (
        first: TaggedType[],
        second: TaggedType[],
        equals: EqualsType<TaggedType>,
    ) => unknown,
][] = [
    [
        "applyArrayPatch",
        (first, second, equals) =>
            applyArrayPatch({
                array: first,
                patch: [{ type: "keep", items: second }],
                equals,
            }),
    ],
    [
        "diffArraySequence",
        (first, second, equals) => diffArraySequence({ first, second, equals }),
    ],
    [
        "diffArrays",
        (first, second, equals) => diffArrays({ first, second, equals }),
    ],
    [
        "diffArraysByKey",
        (first, second, equals) =>
            diffArraysByKey({ first, second, key: "value", equals }),
    ],
    [
        "getDifference",
        (first, second, equals) =>
            getDifference({ array: first, others: [second], equals }),
    ],
    [
        "getIntersection",
        (first, second, equals) =>
            getIntersection({ arrays: [first, second], equals }),
    ],
    [
        "getLongestCommonPrefix",
        (first, second, equals) =>
            getLongestCommonPrefix({ first, second, equals }),
    ],
    [
        "getLongestCommonSubsequence",
        (first, second, equals) =>
            getLongestCommonSubsequence({ first, second, equals }),
    ],
    [
        "getLongestCommonSuffix",
        (first, second, equals) =>
            getLongestCommonSuffix({ first, second, equals }),
    ],
    [
        "getSymmetricDifference",
        (first, second, equals) =>
            getSymmetricDifference({ arrays: [first, second], equals }),
    ],
    [
        "getUnion",
        (first, second, equals) =>
            getUnion({ arrays: [first, second], equals }),
    ],
    [
        "isDisjoint",
        (first, second, equals) => isDisjoint({ first, second, equals }),
    ],
    [
        "isEqualArray",
        (first, second, equals) => isEqualArray({ first, second, equals }),
    ],
    [
        "isPermutationOf",
        (first, second, equals) =>
            isPermutationOf({ array: first, other: second, equals }),
    ],
    [
        "isSubset",
        (first, second, equals) =>
            isSubset({ array: first, of: second, equals }),
    ],
    [
        "isSuperset",
        (first, second, equals) =>
            isSuperset({ array: first, of: second, equals }),
    ],
    [
        "removeItems",
        (first, second, equals) =>
            removeItems({ array: first, values: second, equals }),
    ],
    [
        "withoutValues",
        (first, second, equals) =>
            withoutValues({ array: first, values: second, equals }),
    ],
    [
        "countOccurrences",
        (first, second, equals) =>
            countOccurrences({
                array: first,
                value: second[0] as TaggedType,
                equals,
            }),
    ],
    [
        "getIndexOf",
        (first, second, equals) =>
            getIndexOf({
                array: first,
                value: second[0] as TaggedType,
                equals,
            }),
    ],
    [
        "getLastIndexOf",
        (first, second, equals) =>
            getLastIndexOf({
                array: first,
                value: second[0] as TaggedType,
                equals,
            }),
    ],
    [
        "replaceItem",
        (first, second, equals) =>
            replaceItem({
                array: first,
                item: second[0] as TaggedType,
                replacement: second[0] as TaggedType,
                equals,
            }),
    ],
    [
        "toggleItem",
        (first, second, equals) =>
            toggleItem({ array: first, item: second[0] as TaggedType, equals }),
    ],
];

const oneInputCalls: [
    string,
    (array: TaggedType[], equals: EqualsType<TaggedType>) => unknown,
][] = [
    [
        "findDuplicateIndexes",
        (array, equals) => findDuplicateIndexes({ array, equals }),
    ],
    [
        "findDuplicateItems",
        (array, equals) => findDuplicateItems({ array, equals }),
    ],
    ["getUniqueItems", (array, equals) => getUniqueItems({ array, equals })],
    [
        "getUniqueItems keep last",
        (array, equals) => getUniqueItems({ array, equals, keep: "last" }),
    ],
    ["isUnique", (array, equals) => isUnique({ array, equals })],
];

describe("equals argument order", () => {
    it.each(twoInputCalls)(
        "%s passes the item from the earlier input as left",
        (_name, call) => {
            const [first, second] = tagInputs([3, 1, 2, 3], [2, 3, 5, 1]) as [
                TaggedType[],
                TaggedType[],
            ];
            const { equals, calls } = recordingEquals();
            call(first, second, equals);
            expect(calls.length).toBeGreaterThan(0);
            for (const [left, right] of calls) {
                expect(left).toBeLessThan(right);
            }
        },
    );

    it.each(oneInputCalls)(
        "%s passes the item at the lower index as left",
        (_name, call) => {
            const [array] = tagInputs([3, 1, 3, 2, 1]) as [TaggedType[]];
            const { equals, calls } = recordingEquals();
            call(array, equals);
            expect(calls.length).toBeGreaterThan(0);
            for (const [left, right] of calls) {
                expect(left).toBeLessThan(right);
            }
        },
    );

    it.each([
        ["getUnion", getUnion],
        ["getIntersection", getIntersection],
        ["getSymmetricDifference", getSymmetricDifference],
    ] as const)(
        "%s passes the item from the earlier of three arrays as left",
        (_name, call) => {
            const arrays = tagInputs([3, 1, 2], [2, 3, 5], [5, 1, 3]);
            const { equals, calls } = recordingEquals();
            call({ arrays, equals });
            expect(calls.length).toBeGreaterThan(0);
            for (const [left, right] of calls) {
                expect(left).toBeLessThan(right);
            }
        },
    );

    it("getDifference passes the item of array as left against every other", () => {
        const [array, ...others] = tagInputs([3, 1, 2], [2, 9], [1, 3]) as [
            TaggedType[],
            ...TaggedType[][],
        ];
        const { equals, calls } = recordingEquals();
        getDifference({ array, others, equals });
        expect(calls.length).toBeGreaterThan(0);
        for (const [left, right] of calls) {
            expect(left).toBeLessThan(right);
        }
    });
});

describe("equals call count", () => {
    /** Two items found nowhere, and 1,000 distinct values. */
    const items = [-1, -2];
    const values = Array.from({ length: 1000 }, (_, index) => index);

    function countingEquals(): {
        equals: EqualsType<number>;
        count: () => number;
    } {
        let calls = 0;
        return {
            count: () => calls,
            equals: ({ left, right }) => {
                calls += 1;
                return left === right;
            },
        };
    }

    it.each([
        [
            "withoutValues",
            (equals: EqualsType<number>) =>
                withoutValues({ array: items, values, equals }),
        ],
        [
            "isSubset",
            (equals: EqualsType<number>) =>
                isSubset({ array: items, of: values, equals }),
        ],
        [
            "isSuperset",
            (equals: EqualsType<number>) =>
                isSuperset({ array: values, of: items, equals }),
        ],
        [
            "isDisjoint",
            (equals: EqualsType<number>) =>
                isDisjoint({ first: items, second: values, equals }),
        ],
        [
            "getDifference",
            (equals: EqualsType<number>) =>
                getDifference({ array: items, others: [values], equals }),
        ],
        [
            "getIntersection",
            (equals: EqualsType<number>) =>
                getIntersection({ arrays: [items, values], equals }),
        ],
    ] as const)(
        "%s compares 2 items with 1,000 values at most once each",
        (_name, call) => {
            const { equals, count } = countingEquals();
            call(equals);
            // 2 × 1,000, plus the second item against the first kept one.
            expect(count()).toBeLessThanOrEqual(2001);
        },
    );

    it("getUnion compares each new item with the kept items once", () => {
        const { equals, count } = countingEquals();
        getUnion({ arrays: [values], equals });
        expect(count()).toBe((1000 * 999) / 2);
    });
});
