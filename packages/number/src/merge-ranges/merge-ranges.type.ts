import type { NumberRangeType } from "../types/number-range.type.js";

export type MergeRangesArgumentsType = {
    /** The ranges, in any order. Each end is part of its range. */
    ranges: readonly NumberRangeType[];
    /**
     * The largest distance from the end of one range to the start of the next
     * at which the two are joined, 0 or more. Use 1 for whole numbers, so that
     * `1-3` and `4-6` become `1-6`.
     *
     * @defaultValue `0`
     */
    maximumGap?: number;
};
