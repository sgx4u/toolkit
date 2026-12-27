import type { NumberSelectorType } from "../types/number-selector.type.js";

/**
 * How {@link getCorrelation} measures association: `"pearson"` uses the
 * values, `"spearman"` uses their ranks with ties given the average rank.
 */
export type CorrelationMethodType = "pearson" | "spearman";

export type GetCorrelationArgumentsType<Item> = {
    /** Items that `x` and `y` each read one number from. The array is not mutated. */
    array: readonly Item[];
    /**
     * Key of a number property, or a function that reads the first value of an
     * item.
     */
    x: NumberSelectorType<Item>;
    /**
     * Key of a number property, or a function that reads the second value of an
     * item.
     */
    y: NumberSelectorType<Item>;
    /**
     * `"pearson"` correlates the values. `"spearman"` correlates the ranks of
     * the values, with tied values given their average rank.
     *
     * @defaultValue `"pearson"`
     */
    method?: CorrelationMethodType;
};
