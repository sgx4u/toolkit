export type GetCartesianProductArgumentsType<
    Arrays extends readonly (readonly unknown[])[],
> = {
    /** Arrays to combine. The last array varies fastest. */
    arrays: Arrays;
};

/**
 * One tuple of `getCartesianProduct`: position `n` holds an item of
 * `arrays[n]`.
 */
export type CartesianProductRowType<
    Arrays extends readonly (readonly unknown[])[],
> = { -readonly [Index in keyof Arrays]: Arrays[Index][number] };
