import type { NumberSelectorType } from "../types/number-selector.type.js";

export type DownsampleSeriesArgumentsType<Item> = {
    /** The points, in ascending order of `x`. */
    array: readonly Item[];
    /**
     * Key of a number property, or a function that reads the horizontal value of a
     * point.
     */
    x: NumberSelectorType<Item>;
    /**
     * Key of a number property, or a function that reads the vertical value of a
     * point.
     */
    y: NumberSelectorType<Item>;
    /** The most points to keep, a whole number of at least 2. */
    count: number;
};
