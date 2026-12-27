import type { NumberSourceType } from "../types/number-source.type.js";

export type GetQuartilesArgumentsType<Item> = NumberSourceType<Item>;

/** The three points that cut sorted numbers into four parts. */
export type QuartilesType = {
    /** The 25th percentile. */
    lower: number;
    /** The 50th percentile. */
    median: number;
    /** The 75th percentile. */
    upper: number;
    /** `upper - lower`, the width of the middle half. */
    interquartileRange: number;
};
