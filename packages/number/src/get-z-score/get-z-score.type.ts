import type { NumberSourceType } from "../types/number-source.type.js";

export type GetZScoreArgumentsType<Item> = NumberSourceType<Item> & {
    /** The number to score against the array. */
    value: number;
    /**
     * `true` uses the sample standard deviation. `false` uses the population
     * one.
     *
     * @defaultValue `true`
     */
    sample?: boolean;
};
