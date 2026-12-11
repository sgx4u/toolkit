import type { IterateeType } from "../types/iteratee.type.js";

export type GetStandardDeviationArgumentsType<Item> = {
    /** The array is not mutated. */
    array: readonly Item[];
    /**
     * Reads the number to measure from one item.
     *
     * Omit it when the items are already finite numbers.
     *
     * @defaultValue the item
     */
    by?: IterateeType<Item, number>;
    /**
     * When true or omitted, use the sample variance (`n - 1`), as
     * `@sgx4u/number` does.
     *
     * When false, use the population variance.
     * @defaultValue true
     */
    sample?: boolean;
};
