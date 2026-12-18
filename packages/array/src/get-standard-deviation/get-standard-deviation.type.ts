import type { NumberSourceType } from "../types/number-source.type.js";

export type GetStandardDeviationArgumentsType<Item> = NumberSourceType<Item> & {
    /**
     * `true` uses the sample variance (divides by `n - 1`). `false` uses the
     * population variance (divides by `n`).
     *
     * @defaultValue `true`
     */
    sample?: boolean;
};
