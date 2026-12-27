/** The arguments of `parseJson`, when it takes more than the text. */
export type ParseJsonArgumentsType = {
    /** The JSON text. */
    text: string;
    /**
     * Reads an integer beyond the safe range, such as a 64-bit id, as a
     * `bigint` with every digit. Only a number written as an integer changes: a
     * number with a point or an exponent, such as `1e30`, stays a number. It
     * needs the source text of a value in a `JSON.parse` reviver, which Node 21,
     * Chrome 114, Firefox 135 and Safari 18.4 give; in an engine without it, the
     * call throws.
     *
     * @defaultValue false
     */
    isKeepingLargeIntegers?: boolean;
};
