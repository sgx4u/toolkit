import type { NumberSourceType } from "../types/number-source.type.js";

export type GetVarianceArgumentsType<Item> = NumberSourceType<Item> & {
    /**
     * `true` divides by `n - 1` (sample variance), `false` by `n` (population
     * variance).
     *
     * @defaultValue `true`
     */
    sample?: boolean;
};
