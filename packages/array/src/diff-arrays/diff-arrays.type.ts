import type { EqualsType } from "../types/equals.type.js";

/** Items present on only one side of a multiset comparison. */
export type ArrayMultisetDiffType<Item> = {
    /** Items of `second` that no item of `first` matched, in order. */
    added: Item[];
    /** Items of `first` that no item of `second` matched, in order. */
    removed: Item[];
};

export type DiffArraysArgumentsType<Item> = {
    /** The previous array. */
    first: readonly Item[];
    /** The next array. */
    second: readonly Item[];
    /**
     * Equality for an item of `first`, as `left`, and an item of `second`. One
     * match uses up one item on each side.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
