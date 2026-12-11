import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { IterateeType } from "../types/iteratee.type.js";
import { binarySearch } from "../binary-search/binary-search.js";
import { getSortedInsertIndex } from "../get-sorted-insert-index/get-sorted-insert-index.js";
import { getSortedLastInsertIndex } from "../get-sorted-last-insert-index/get-sorted-last-insert-index.js";
import { insertSorted } from "../insert-sorted/insert-sorted.js";
import { mergeSorted } from "../merge-sorted/merge-sorted.js";
import { sortBy } from "../sort-by/sort-by.js";

/** Keys of every kind the comparator orders, including the unordered ones. */
const keyPool: readonly unknown[] = [
    0,
    -0,
    1,
    2,
    10,
    -5,
    1.5,
    Number.NaN,
    1n,
    3n,
    "a",
    "A",
    "á",
    "b",
    "B",
    "item2",
    "item10",
    "Item2",
    "01",
    "1",
    "10",
    "",
    null,
    undefined,
    new Date(0),
    new Date(1000),
    new Date(Number.NaN),
    true,
    false,
];

type OptionsType = {
    direction?: "ascending" | "descending";
    nulls?: "first" | "last";
    sensitivity?: "base" | "accent" | "case" | "variant";
    numeric?: boolean;
};

type WrappedType = { inner: unknown };

const options = fc.record(
    {
        direction: fc.constantFrom("ascending", "descending"),
        nulls: fc.constantFrom("first", "last"),
        sensitivity: fc.constantFrom("base", "accent", "case", "variant"),
        numeric: fc.boolean(),
    },
    { requiredKeys: [] },
) as fc.Arbitrary<OptionsType>;

const key = fc.constantFrom(...keyPool);

describe("sorted search agrees with sortBy", () => {
    it("on single-key sorts across direction, nulls, sensitivity and numeric", () => {
        fc.assert(
            fc.property(
                options,
                fc.constantFrom("item", "property", "function"),
                fc.array(key, { maxLength: 10 }),
                key,
                fc.array(key, { maxLength: 6 }),
                (callOptions, shape, keys, valueKey, otherKeys) => {
                    const wrap = (inner: unknown, id: number): unknown =>
                        shape === "item" ? inner : { inner, id };
                    const read = (item: unknown): unknown =>
                        shape === "item"
                            ? item
                            : (item as { inner: unknown }).inner;
                    const by: IterateeType<unknown> | undefined =
                        shape === "item"
                            ? undefined
                            : shape === "property"
                              ? "inner"
                              : read;
                    const sortKeys = [by ?? read];
                    const searchOptions =
                        by === undefined ? callOptions : { ...callOptions, by };
                    const sorted = sortBy({
                        array: keys.map(wrap),
                        keys: sortKeys,
                        ...callOptions,
                    }) as unknown[];
                    const value = wrap(valueKey, -1);

                    // References come from sortBy itself: a stable sort puts
                    // the value before its equals when it is first, and after
                    // them when it is last.
                    const wrappedKeys = [
                        (wrapped: WrappedType) => read(wrapped.inner),
                    ];
                    const sortWrapped = (items: unknown[]): WrappedType[] =>
                        sortBy({
                            array: items as WrappedType[],
                            keys: wrappedKeys,
                            ...callOptions,
                        }) as WrappedType[];
                    // A wrapper keeps its identity, so a primitive value is
                    // found even when an equal item is in the array.
                    const positionOf = (
                        items: unknown[],
                        at: number,
                    ): number => {
                        const wrapped = items.map((inner) => ({ inner }));
                        return sortWrapped(wrapped).indexOf(
                            wrapped[at] as WrappedType,
                        );
                    };
                    const left = positionOf([value, ...sorted], 0);
                    const right = positionOf([...sorted, value], sorted.length);
                    const match = sorted.findIndex((item) => {
                        const itemKey = read(item);
                        return (
                            itemKey === valueKey ||
                            (Number.isNaN(itemKey) && Number.isNaN(valueKey))
                        );
                    });

                    expect(
                        getSortedInsertIndex({
                            array: sorted,
                            value,
                            ...searchOptions,
                        }),
                    ).toBe(left);
                    expect(
                        getSortedLastInsertIndex({
                            array: sorted,
                            value,
                            ...searchOptions,
                        }),
                    ).toBe(right);
                    expect(
                        binarySearch({
                            array: sorted,
                            value,
                            ...searchOptions,
                        }),
                    ).toBe(match === -1 ? undefined : match);
                    expect(
                        insertSorted({
                            array: sorted,
                            value,
                            ...searchOptions,
                        }),
                    ).toEqual([
                        ...sorted.slice(0, left),
                        value,
                        ...sorted.slice(left),
                    ]);

                    const other = sortBy({
                        array: otherKeys.map((inner, index) =>
                            wrap(inner, 100 + index),
                        ),
                        keys: sortKeys,
                        ...callOptions,
                    }) as unknown[];
                    expect(
                        mergeSorted({
                            first: sorted,
                            second: other,
                            ...searchOptions,
                        }),
                    ).toEqual(
                        sortWrapped(
                            [...sorted, ...other].map((inner) => ({ inner })),
                        ).map((wrapped) => wrapped.inner),
                    );
                },
            ),
            { numRuns: 2000, seed: 1 },
        );
    });
});
