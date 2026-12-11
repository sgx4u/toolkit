export type ConcatArraysArgumentsType<Item> = {
    /** Arrays to concatenate, in order. Every slot must be an array. */
    arrays: readonly (readonly Item[])[];
};
