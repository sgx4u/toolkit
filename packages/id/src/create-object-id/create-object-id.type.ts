/** Options of {@link createObjectId}. */
export type CreateObjectIdArgumentsType = {
    /**
     * Gives the time in milliseconds since 1970.
     *
     * @defaultValue `Date.now`
     */
    now?: () => number;
    /**
     * Gives that many random bytes; fewer throw a `RangeError`. The whole id
     * after the time then comes from it. Set it only for results that repeat,
     * as in a test.
     *
     * @defaultValue `crypto.getRandomValues`
     */
    random?: (byteLength: number) => Uint8Array;
};
