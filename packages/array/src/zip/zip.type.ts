/** How {@link zip} chooses the number of tuples. */
export type ZipModeType = "longest" | "shortest" | "strict";

/**
 * One tuple of {@link zip}: position `n` holds an item of `arrays[n]`, or
 * `Fill` when that array has no item at the index.
 */
export type ZipRowType<
    Arrays extends readonly (readonly unknown[])[],
    Fill = undefined,
> = { -readonly [Index in keyof Arrays]: Arrays[Index][number] | Fill };

export type ZipArgumentsType<
    Arrays extends readonly (readonly unknown[])[],
    Fill = undefined,
> = {
    /** Arrays to combine by index. */
    arrays: Arrays;
    /**
     * Which tuples to keep. `"longest"` fills missing entries, `"shortest"`
     * stops at the shortest array, and `"strict"` throws when the lengths
     * differ.
     *
     * @defaultValue `"longest"`
     */
    mode?: ZipModeType;
    /**
     * Value used for a missing entry when `mode` is `"longest"`.
     *
     * @defaultValue `undefined`
     */
    fillValue?: Fill;
};
