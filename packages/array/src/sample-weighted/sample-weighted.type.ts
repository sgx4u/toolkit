import type { IterateeType } from "../types/iteratee.type.js";

export type SampleWeightedArgumentsType<Item> = {
    /** Items to draw from. */
    array: readonly Item[];
    /**
     * A property key, or a function of the item, its index and the array, that
     * reads the weight of an item. Each weight is a finite number of at least
     * 0, and the weights add up to a finite number above 0.
     */
    weight: IterateeType<Item, number>;
    /**
     * How many items to draw, a non-negative integer.
     *
     * @defaultValue `1`
     */
    count?: number;
    /**
     * When `true`, a drawn item keeps its weight and can be drawn again.
     *
     * @defaultValue `false`
     */
    replacement?: boolean;
    /**
     * Source of numbers in `[0, 1)`. Ignored when `seed` is set.
     *
     * @defaultValue `Math.random`
     */
    random?: () => number;
    /**
     * A finite number that makes the draw repeatable: the same inputs and seed
     * give the same result on every run and machine. It wins over `random`.
     *
     * @defaultValue No seed, so `random` supplies the numbers.
     */
    seed?: number;
};
