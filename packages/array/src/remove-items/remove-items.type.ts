import type { EqualsType } from "../types/equals.type.js";
import type { PredicateType } from "../types/iteratee.type.js";

export type RemoveItemsArgumentsType<Item> = {
    /** The array is not mutated. */
    array: readonly Item[];

    /**
     * Keeps an item when this returns false.
     *
     * An item is removed when the predicate matches or the item equals one
     * of `values`. At least one of `predicate` and `values` is required,
     * even when `array` is not an array.
     */
    predicate?: PredicateType<Item>;

    /** Comparison uses `equals`. */
    values?: readonly Item[];

    /**
     * Compares an item with a value.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
