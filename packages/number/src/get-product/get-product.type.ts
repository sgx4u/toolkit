import type { NumberSourceType } from "../types/number-source.type.js";

/** The numbers `getProduct` reads: an array of numbers, or any items with `by`. */
export type GetProductArgumentsType<Item> = NumberSourceType<Item>;
