import type { EqualsType } from "../types/equals.type.js";

export type CountOccurrencesArgumentsType<Item> = {
    /** The items to scan. */
    array: readonly Item[];
    /** The value to count. */
    value: Item;
    /**
     * Compares an item (`left`) with `value` (`right`).
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
