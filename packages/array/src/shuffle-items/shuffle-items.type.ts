export type ShuffleItemsArgumentsType<Item> = {
    /** Items to reorder. The array is not mutated. */
    array: readonly Item[];
    /**
     * Source of numbers in `[0, 1)`. Ignored when `seed` is set.
     *
     * @defaultValue `Math.random`
     */
    random?: () => number;
    /**
     * A finite number that makes the order repeatable: the same seed and array
     * give the same result on every run and machine. It wins over `random`.
     *
     * @defaultValue No seed, so `random` supplies the numbers.
     */
    seed?: number;
};
