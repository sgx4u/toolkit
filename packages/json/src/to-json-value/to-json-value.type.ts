/** The arguments of `toJsonValue`. */
export type ToJsonValueArgumentsType = {
    /** The value to copy. */
    value: unknown;
    /**
     * The deepest level of objects and arrays that is copied, from 0 to 500. A
     * deeper one becomes `"[Too deep]"`. A number that is negative or `NaN`
     * gives the default.
     *
     * @defaultValue 500
     */
    maximumDepth?: number;
    /**
     * The most items and properties that are copied, counted over the whole
     * value. Where they run out, `"[Truncated]"` stands for the rest. A negative
     * number copies none, as 0 does, and `NaN` gives the default.
     *
     * @defaultValue 10000
     */
    maximumItems?: number;
};
