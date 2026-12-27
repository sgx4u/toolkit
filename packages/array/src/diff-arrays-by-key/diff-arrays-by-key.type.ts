import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type DiffArraysByKeyArgumentsType<Item> = {
    /** The previous array. */
    first: readonly Item[];
    /** The next array. */
    second: readonly Item[];
    /**
     * Identity of an item: a property key, or a function of the item, its index
     * and the array. Keys are compared with SameValueZero. A dotted string such
     * as `"address.city"` is one property name, not a path. The first item with
     * a key is the one that is compared; later items with the same key are
     * extra.
     */
    by: IterateeType<Item>;
    /**
     * Compares the item of `first` (as `left`) and the item of `second` (as
     * `right`) that share a key.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
