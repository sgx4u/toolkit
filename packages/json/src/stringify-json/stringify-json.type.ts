/** The arguments of `stringifyJson`. */
export type StringifyJsonArgumentsType = {
    /** The value to write. */
    value: unknown;
    /**
     * Indentation, as `JSON.stringify` takes it: a number of spaces or a string.
     *
     * @defaultValue no white space
     */
    space?: number | string;
    /**
     * Writes every object's keys in sorted order.
     *
     * @defaultValue false
     */
    sortKeys?: boolean;
    /**
     * Writes a `bigint` as a JSON number with every digit, the pair of the
     * option of `parseJson`. It needs `JSON.rawJSON`, which Node 21, Chrome 114,
     * Firefox 135 and Safari 18.4 have; in an engine without it, the call
     * throws.
     *
     * @defaultValue false
     */
    isKeepingLargeIntegers?: boolean;
};
