import type { EqualsType } from "../types/equals.type.js";

export type CountOccurrencesArgumentsType<Item> = {
    /** Items to scan. */
    array: readonly Item[];
    /**
     * The value to count. `undefined` counts holes and missing elements.
     */
    value: Item;
    /**
     * Equality for `value` and an item.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
