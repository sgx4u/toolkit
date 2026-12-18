import type { EqualsType } from "../types/equals.type.js";

export type DiffArraySequenceArgumentsType<Item> = {
    /** The array the patch starts from. */
    first: readonly Item[];
    /** The array the patch produces. */
    second: readonly Item[];
    /**
     * Compares an item of `first` (as `left`) with an item of `second`.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
};
