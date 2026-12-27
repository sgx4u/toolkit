/** Options of {@link createNanoId}. */
export type CreateNanoIdArgumentsType = {
    /**
     * Characters in the id, from 1 to 10000.
     *
     * @defaultValue 21
     */
    length?: number;
    /**
     * 2 to 256 different characters to pick from, such as one of
     * `ID_ALPHABETS`.
     *
     * @defaultValue `ID_ALPHABETS.urlSafe`
     */
    alphabet?: string;
    /**
     * Gives that many random bytes; fewer throw a `RangeError`. Set it only for
     * results that repeat, as in a test.
     *
     * @defaultValue `crypto.getRandomValues`
     */
    random?: (byteLength: number) => Uint8Array;
};
