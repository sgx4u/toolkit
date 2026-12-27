export type SampleItemsArgumentsType<Item> = {
    /** Items to draw from. The array is not mutated. */
    array: readonly Item[];
    /** How many distinct items to draw: a non-negative integer. Above the array length, every item is returned. */
    count: number;
    /**
     * Source of numbers in `[0, 1)`. Ignored when `seed` is set.
     *
     * @defaultValue `Math.random`
     */
    random?: () => number;
    /**
     * A finite number that makes the draw repeatable: the same seed, array and
     * count give the same result on every run and machine. It wins over
     * `random`.
     *
     * @defaultValue No seed, so `random` supplies the numbers.
     */
    seed?: number;
};
