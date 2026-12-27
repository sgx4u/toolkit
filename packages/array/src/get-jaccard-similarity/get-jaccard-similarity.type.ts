import type { IterateeType } from "../types/iteratee.type.js";

export type GetJaccardSimilarityArgumentsType<Item> = {
    /** The first array. Repeats are counted once. The array is not mutated. */
    first: readonly Item[];
    /** The second array. Repeats are counted once. The array is not mutated. */
    second: readonly Item[];
    /**
     * Property key or function. When set, items are the same when this key is
     * the same under SameValueZero.
     *
     * @defaultValue The items themselves, compared with SameValueZero.
     */
    by?: IterateeType<Item>;
};
