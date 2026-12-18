import type { NumberSourceType } from "../types/number-source.type.js";

/** The numbers `getMean` reads: an array of numbers, or any items with `by`. */
export type GetMeanArgumentsType<Item> = NumberSourceType<Item>;
