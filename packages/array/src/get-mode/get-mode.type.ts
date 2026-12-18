import type { IterateeType } from "../types/iteratee.type.js";

export type GetModeArgumentsType<Item> = {
    /** Items to count. */
    array: readonly Item[];
    /**
     * Property key or function that reads the key whose frequency is counted.
     * Keys are compared with SameValueZero.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item>;
};
