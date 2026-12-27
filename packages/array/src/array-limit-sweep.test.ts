import { describe, expect, it } from "vitest";
import * as arrayTopic from "./topics/array.topic.js";

/**
 * The limit sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. A call may return, or throw the
 * package's own `RangeError` (`<functionName>: ...`). Anything else fails: an
 * engine error, a changed input, or a call that does not finish in time.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** A truthy check on numbers, used wherever a predicate is needed. */
const isEven = (item: number): boolean => item % 2 === 0;

const rows = [
    { id: 2, name: "b", group: "x" },
    { id: 1, name: "a", group: "x" },
    { id: 3, name: "c", group: "y" },
];

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    applyArrayPatch: {
        array: [1, 2],
        patch: [
            { type: "keep", items: [1] },
            { type: "remove", items: [2] },
            { type: "insert", items: [9] },
        ],
    },
    binarySearch: { array: [1, 2, 2, 3], value: 2 },
    chunk: { array: [1, 2, 3, 4, 5], size: 2 },
    chunkBy: { array: rows, by: "group" },
    chunkByWeight: {
        array: [1, 2, 3],
        weight: (item: number) => item,
        maximumWeight: 3,
        maximumSize: 2,
    },
    chunkWhen: {
        array: [1, 2, 9],
        shouldSplit: ({
            previous,
            current,
        }: {
            previous: number;
            current: number;
        }) => current - previous > 5,
    },
    compact: [0, 1, null, "a"],
    countBy: { array: rows, by: "group" },
    countOccurrences: { array: [1, 2, 1], value: 1 },
    createComparator: { keys: ["id"] },
    createRange: { start: 0, end: 5, step: 1 },
    createWindows: { array: [1, 2, 3, 4], size: 2, step: 1 },
    cycleItems: { array: [1, 2, 3], count: 5 },
    diffArraySequence: { first: [1, 2, 3], second: [1, 3, 4] },
    diffArrays: { first: [1, 1, 2], second: [1, 3] },
    diffArraysByKey: { first: rows, second: rows.slice(1), by: "id" },
    dropLastWhile: { array: [1, 2, 4, 6], predicate: isEven },
    dropWhile: { array: [2, 4, 5, 6], predicate: isEven },
    distributeItems: { array: [1, 2, 3, 4], groupCount: 2 },
    ensureArray: [1, 2],
    everyAsync: { array: [2, 4], predicate: isEven, concurrency: 2 },
    filterAsync: { array: [1, 2, 3], predicate: isEven, concurrency: 2 },
    findAsync: { array: [1, 2, 3], predicate: isEven, concurrency: 2 },
    findDuplicateIndexes: { array: [1, 2, 1] },
    findDuplicateItems: { array: [1, 2, 1] },
    findIndexes: { array: [1, 2, 4], predicate: isEven },
    flatMapAsync: {
        array: [1, 2],
        mapper: (item: number) => [item, item],
        concurrency: 2,
    },
    forEachAsync: { array: [1, 2], visitor: () => undefined, concurrency: 2 },
    getCartesianProduct: { arrays: [[1, 2], ["a"]] },
    getCombinations: { array: [1, 2, 3], size: 2 },
    getConsecutiveRanges: { array: [1, 2, 3, 5] },
    getDependencyLevels: {
        array: rows,
        by: "id",
        dependsOn: (row: { id: number }) => [row.id - 1],
    },
    getDifference: { array: [1, 2, 3], others: [[2], [4]] },
    getExtent: { array: [3, 1, 2] },
    getFrequencies: { array: ["a", "b", "a"] },
    getIntersection: {
        arrays: [
            [1, 2],
            [2, 3],
        ],
    },
    getItemsAt: { array: ["a", "b", "c"], indexes: [2, 0, -1] },
    getJaccardSimilarity: { first: [1, 2, 3], second: [2, 3, 4] },
    getLongestCommonPrefix: { first: [1, 2, 3], second: [1, 2, 9] },
    getLongestCommonSubsequence: { first: [1, 2, 3, 4], second: [2, 4, 6] },
    getLongestCommonSuffix: { first: [1, 2, 3], second: [9, 2, 3] },
    getMax: { array: [3, 1, 2] },
    getMin: { array: [3, 1, 2] },
    getOrderKeyBetween: {},
    getOrderKeysBetween: { before: "a0", after: "a1", count: 3 },
    getPageItems: { array: [1, 2, 3], page: 1, pageSize: 2 },
    getPaginationRange: {
        page: 2,
        pageCount: 10,
        siblingCount: 1,
        boundaryCount: 1,
    },
    getPairs: [1, 2, 3],
    getPermutations: { array: [1, 2, 3], size: 2 },
    getPowerSet: [1, 2],
    getRanks: { array: [3, 1, 2] },
    getSortedInsertIndex: { array: [1, 2, 4], value: 3 },
    getSortedLastInsertIndex: { array: [1, 2, 4], value: 2 },
    getSymmetricDifference: {
        arrays: [
            [1, 2],
            [2, 3],
        ],
    },
    getTopItems: { array: rows, keys: ["id"], count: 2 },
    getUnion: {
        arrays: [
            [1, 2],
            [2, 3],
        ],
    },
    getUniqueItems: { array: [1, 2, 1] },
    getUniqueItemsBy: { array: rows, by: "group" },
    getUniqueSorted: { array: [1, 1, 2] },
    getWindowAggregates: {
        array: [1, 2, 3, 4],
        size: 2,
        step: 1,
        aggregate: "sum",
    },
    groupBy: { array: rows, by: "group" },
    groupByKeys: { array: rows, keys: ["group", "name"] },
    groupLinkedItems: {
        array: rows,
        keys: ({ name, group }: { name: string; group: string }) => [
            name,
            group,
        ],
    },
    indexBy: { array: rows, by: "id" },
    insertSorted: { array: [1, 3, 5], value: 4 },
    interleave: [[1, 2, 3], [4]],
    intersperse: { array: [1, 2, 3], separator: 0 },
    isArrayLike: { length: 2 },
    isDisjoint: { first: [1, 2], second: [3] },
    isEqualArray: { first: [1, 2], second: [1, 2] },
    isNonEmptyArray: [1],
    isPermutationOf: { first: [1, 2, 1], second: [1, 1, 2] },
    isSorted: { array: [1, 2, 3] },
    isSubset: { array: [1], of: [1, 2] },
    isSuperset: { array: [1, 2], of: [1] },
    isTypedArray: new Uint8Array(2),
    isUnique: { array: [1, 2, 3] },
    joinByKey: { left: rows, right: rows.slice(1), by: "id" },
    joinItems: { array: ["a", "b", "c"], lastSeparator: " and " },
    mapAsync: {
        array: [1, 2],
        mapper: (item: number) => item * 2,
        concurrency: 2,
    },
    mapAsyncSettled: {
        array: [1, 2],
        mapper: (item: number) => item * 2,
        concurrency: 2,
    },
    mergeSorted: { first: [1, 3], second: [2, 4] },
    moveItem: { array: [1, 2, 3], from: 0, to: 2 },
    moveItems: { array: [1, 2, 3], indexes: [0, 1], to: 2 },
    orderByKeys: { array: rows, keys: [1, 2], key: "id" },
    padArrayEnd: { array: [1, 2], length: 4, value: 0 },
    padArrayStart: { array: [1, 2], length: 4, value: 0 },
    paginate: { array: [1, 2, 3], page: 1, pageSize: 2 },
    partition: { array: [1, 2, 3], predicate: isEven },
    partitionBy: { array: [1, 2, 3], predicates: [isEven] },
    reduceAsync: {
        array: [1, 2, 3],
        initialValue: 0,
        reducer: (sum: number, item: number) => sum + item,
    },
    pivotRows: { array: rows, row: "id", column: "group", value: "name" },
    removeAtIndexes: { array: [1, 2, 3], indexes: [0, -1] },
    removeItems: { array: [1, 2, 3], values: [2] },
    repeatArray: { array: [1, 2], times: 2 },
    replaceItem: { array: [1, 2, 1], item: 1, replacement: 9 },
    rotateItems: { array: [1, 2, 3], steps: 1 },
    sampleItem: { array: [1, 2, 3], seed: 1 },
    sampleItems: { array: [1, 2, 3], count: 2, seed: 1 },
    sampleWeighted: { array: rows, weight: "id", count: 2, seed: 1 },
    scanItems: {
        array: [1, 2, 3],
        initial: 0,
        reducer: (sum: number, item: number) => sum + item,
    },
    shuffleItems: { array: [1, 2, 3], seed: 1 },
    someAsync: { array: [1, 2], predicate: isEven, concurrency: 2 },
    sortBy: { array: rows, keys: ["group", "id"] },
    sortByOrder: { array: rows, order: [3, 1], by: "id" },
    sortNatural: { array: ["item10", "item2"] },
    sortTopologically: {
        array: [
            { id: 2, needs: [1] },
            { id: 1, needs: [] },
        ],
        by: "id",
        dependsOn: (item: { needs: number[] }) => item.needs,
    },
    splitAt: { array: [1, 2, 3], index: 1 },
    splitWhen: { array: [1, 2, 3], predicate: isEven },
    swapItems: { array: [1, 2, 3], firstIndex: 0, secondIndex: 2 },
    takeLastWhile: { array: [1, 2, 4], predicate: isEven },
    takeWhile: { array: [2, 4, 5], predicate: isEven },
    toggleItem: { array: [1, 2, 3], item: 2 },
    unzip: [
        [1, "a"],
        [2, "b"],
    ],
    unzipWith: {
        rows: [
            [1, 2],
            [3, 4],
        ],
        combine: (column: unknown[]) => column.length,
    },
    upsertByKey: {
        array: rows,
        items: [{ id: 1, name: "z", group: "x" }],
        by: "id",
    },
    updateAt: { array: [1, 2, 3], index: 1, updater: 9 },
    updateWhere: {
        array: [1, 2, 3],
        predicate: isEven,
        updater: (item: number) => item * 10,
    },
    zip: {
        arrays: [
            [1, 2],
            ["a", "b"],
        ],
    },
    zipWith: {
        arrays: [
            [1, 2],
            [10, 20],
        ],
        combine: (items: unknown[]) => items.length,
    },
};

/**
 * Counts, sizes and indexes a caller passes by mistake: zero, a negative, a
 * fraction below and above the length of the sample arrays, and one past the
 * size limit.
 */
const awkwardNumbers = [0, -1, 1.5, 10.5, 1_000_001];

const functionNames = Object.entries(arrayTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("limit sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns or throws its own RangeError",
        async (name) => {
            const call = (
                arrayTopic as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
                let thrown: unknown;
                try {
                    await call(argument);
                } catch (error) {
                    thrown = error;
                }

                if (thrown === undefined) continue;
                expect(thrown, describeCall(name, argument)).toBeInstanceOf(
                    RangeError,
                );
                expect(
                    (thrown as RangeError).message,
                    describeCall(name, argument),
                ).toMatch(new RegExp(`^${name}: `));
            }
        },
    );
});

/**
 * Lists the ordinary argument and its awkward forms: each array emptied, each
 * list of arrays with empty arrays, and each number replaced by every awkward
 * number. Every value is frozen, so a function that changes its input throws
 * a `TypeError` and fails the sweep.
 */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary)];
    if (isPlainObject(ordinary)) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }

    return variants.map(freezeDeep);
}

/** The awkward forms of one value: none for a value that is not an array or a number. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "number") return awkwardNumbers;
    if (!Array.isArray(value)) return [];

    return value.length > 0 && value.every(Array.isArray)
        ? [[], value.map(() => [])]
        : [[]];
}

/** Freezes arrays and plain objects all the way down, and leaves functions and class instances alone. */
function freezeDeep<Value>(value: Value): Value {
    if (Array.isArray(value) || isPlainObject(value)) {
        for (const inner of Object.values(value)) freezeDeep(inner);
        Object.freeze(value);
    }

    return value;
}

/** Whether a value is an object literal, not an array, a function or a class instance. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        Object.getPrototypeOf(value) === Object.prototype
    );
}

/** Names the call in a failure message, so the failing input is readable. */
function describeCall(name: string, argument: unknown): string {
    return `${name}(${JSON.stringify(argument, (_key, value: unknown) =>
        typeof value === "function" ? "<function>" : value,
    )})`;
}
