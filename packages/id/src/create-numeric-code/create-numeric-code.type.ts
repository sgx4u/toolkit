/** Options of {@link createNumericCode}. */
export type CreateNumericCodeArgumentsType = {
    /**
     * Digits in the code, from 1 to 10000.
     *
     * @defaultValue 6
     */
    length?: number;
    /**
     * Gives that many random bytes; fewer throw a `RangeError`. Set it only for
     * results that repeat, as in a test.
     *
     * @defaultValue `crypto.getRandomValues`
     */
    random?: (byteLength: number) => Uint8Array;
};
