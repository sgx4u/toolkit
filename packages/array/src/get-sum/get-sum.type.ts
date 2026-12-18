import type { NumberSourceType } from "../types/number-source.type.js";

/** The numbers `getSum` reads: an array of numbers, or any items with `by`. */
export type GetSumArgumentsType<Item> = NumberSourceType<Item>;
