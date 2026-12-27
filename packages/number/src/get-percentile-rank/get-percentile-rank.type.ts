import type { NumberSourceType } from "../types/number-source.type.js";

export type GetPercentileRankArgumentsType<Item> = NumberSourceType<Item> & {
    /** The number to place among the numbers of the array. */
    value: number;
};
