export type GetConsecutiveRangesArgumentsType = {
    /** Numbers to group into runs. The array is not mutated. */
    array: readonly number[];
};

/** One run of consecutive integers, from the first through the last, inclusive. */
export type ConsecutiveRangeType = [start: number, end: number];
