import type { NumberSourceType } from "../types/number-source.type.js";

/** The numbers `getRunningTotals` reads: an array of numbers, or any items with `by`. */
export type GetRunningTotalsArgumentsType<Item> = NumberSourceType<Item>;
