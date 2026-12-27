import type { NumberSourceType } from "../types/number-source.type.js";

/**
 * How {@link getPercentile} turns a rank that falls between two numbers into
 * one number: `"linear"` interpolates between them, `"nearest"` takes the
 * closer one.
 */
export type PercentileMethodType = "linear" | "nearest";

export type GetPercentileArgumentsType<Item> = NumberSourceType<Item> & {
    /** Which percentile to return, from 0 through 100. */
    percentile: number;
    /**
     * How a rank between two numbers becomes one number. `"linear"`
     * interpolates between the two numbers around the rank. `"nearest"` takes
     * the number at the rounded rank, with `.5` rounding up.
     *
     * @defaultValue `"linear"`
     */
    method?: PercentileMethodType;
};
