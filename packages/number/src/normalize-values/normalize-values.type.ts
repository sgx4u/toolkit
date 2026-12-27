import type { NumberSourceType } from "../types/number-source.type.js";

/**
 * How {@link normalizeValues} scales the numbers: `"min-max"` maps the
 * smallest to `0` and the largest to `1`, `"z-score"` subtracts the mean and
 * divides by the population standard deviation.
 */
export type NormalizeMethodType = "min-max" | "z-score";

export type NormalizeValuesArgumentsType<Item> = NumberSourceType<Item> & {
    /**
     * `"min-max"` maps the values onto `0` through `1`. `"z-score"` gives
     * population z-scores.
     *
     * @defaultValue `"min-max"`
     */
    method?: NormalizeMethodType;
};
