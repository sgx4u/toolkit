import type { EqualsType } from "../types/equals.type.js";

export type ReplaceItemArgumentsType<Item> = {
    /** Items to replace in. It is not mutated. */
    array: readonly Item[];
    /** Item to find. */
    item: Item;
    /** Written in place of a match. */
    replacement: Item;
    /**
     * Compares an array item (`left`) with `item` (`right`).
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
    /**
     * When true, every match is replaced. Otherwise only the first match is.
     *
     * @defaultValue `false`
     */
    all?: boolean;
};
