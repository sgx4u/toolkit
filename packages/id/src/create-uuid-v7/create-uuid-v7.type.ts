/** Options of {@link createUuidV7}. */
export type CreateUuidV7ArgumentsType = {
    /**
     * Gives the time in milliseconds since 1970.
     *
     * @defaultValue `Date.now`
     */
    now?: () => number;
    /**
     * Gives that many random bytes; fewer throw a `RangeError`. Set it only for
     * results that repeat, as in a test or for the lowest id of a time.
     *
     * @defaultValue `crypto.getRandomValues`
     */
    random?: (byteLength: number) => Uint8Array;
};
