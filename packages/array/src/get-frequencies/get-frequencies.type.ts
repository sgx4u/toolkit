import type { IterateeType } from "../types/iteratee.type.js";

/**
 * One distinct value and how often it appears.
 *
 * `Value` is `Item` when `by` is omitted, and `unknown` for the key that `by`
 * returns.
 */
export type FrequencyEntryType<Item, Value = Item> = {
    /** The item when `by` is omitted, otherwise the key `by` returned. */
    value: Value;
    /** The first item that produced `value`. */
    item: Item;
    /** How many items produced `value`. */
    count: number;
};

export type GetFrequenciesArgumentsType<Item> = {
    /** Items to count. */
    array: readonly Item[];
    /**
     * A property key or a function that reads the value to count. Values are
     * compared with SameValueZero.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item>;
};
