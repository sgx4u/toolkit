import type { ZipModeType, ZipRowType } from "../zip/zip.type.js";

export type ZipWithArgumentsType<
    Arrays extends readonly (readonly unknown[])[],
    Result,
    Fill = undefined,
> = {
    /** Arrays to combine by index. */
    arrays: Arrays;
    /**
     * Called once per tuple with the tuple as one array and its index. Its
     * return values make up the result.
     */
    combine: (items: ZipRowType<Arrays, Fill>, index: number) => Result;
    /**
     * Which tuples to combine, as in `zip`.
     *
     * @defaultValue `"longest"`
     */
    mode?: ZipModeType;
    /**
     * Value passed to `combine` for a missing entry when `mode` is `"longest"`.
     *
     * @defaultValue `undefined`
     */
    fillValue?: Fill;
};
