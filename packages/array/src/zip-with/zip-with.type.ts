import type { ZipModeType } from "../zip/zip.type.js";

export type ZipWithArgumentsType<Result> = {
    /** Arrays to combine by index. Every slot must be an array. */
    arrays: readonly (readonly unknown[])[];

    /**
     * Called with one tuple and its index. The tuple's items line up with
     * `arrays`.
     */
    combine: (items: unknown[], index: number) => Result;

    /**
     * Which tuples to combine. The rules match `zip`.
     *
     * @defaultValue "longest"
     */
    mode?: ZipModeType;

    /**
     * Value passed to `combine` for a missing entry when `mode` is `"longest"`.
     *
     * @defaultValue undefined
     */
    fillValue?: unknown;
};
