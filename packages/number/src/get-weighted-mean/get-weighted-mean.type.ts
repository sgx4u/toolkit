import type { NumberSelectorType } from "../types/number-selector.type.js";

/**
 * What `getWeightedMean` reads: an array of numbers with a `weight`, or an
 * array of any items with a `value` and a `weight`.
 */
export type GetWeightedMeanArgumentsType<Item> =
    WeightedNumbersType | WeightedItemsType<Item>;

/** The arguments for an array of numbers. */
export type WeightedNumbersType = {
    /** The numbers to average. */
    array: readonly number[];
    /**
     * A function of the item, its index and the array that reads the weight of
     * an item. Each weight is a finite number of at least 0.
     */
    weight: NumberSelectorType<number>;
    /**
     * A function that reads the value of an item.
     *
     * @defaultValue The item.
     */
    value?: NumberSelectorType<number>;
};

/** The arguments for an array of any items. */
export type WeightedItemsType<Item> = {
    /** Items that `value` and `weight` read one number from. */
    // The conditional type lets TypeScript find `Item` when the whole union is
    // passed on, as in `NumberSourceType`.
    array: ReadonlyArray<Item extends unknown ? Item : never>;
    /**
     * The key of a number property, or a function of the item, its index and
     * the array, that reads the weight of an item. Each weight is a finite
     * number of at least 0.
     */
    weight: NumberSelectorType<Item>;
    /** Key of a number property, or a function that reads the value of an item. */
    value: NumberSelectorType<Item>;
};
