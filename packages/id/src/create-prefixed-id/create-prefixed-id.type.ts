/** Arguments of {@link createPrefixedId}. */
export type CreatePrefixedIdArgumentsType = {
    /**
     * What the id is for, such as `user`: letters and digits, with single
     * underscores between them.
     */
    prefix: string;
    /**
     * Gives the time in milliseconds since 1970.
     *
     * @defaultValue `Date.now`
     */
    now?: () => number;
    /**
     * Gives that many random bytes; fewer throw a `RangeError`. Set it only for
     * results that repeat, as in a test.
     *
     * @defaultValue `crypto.getRandomValues`
     */
    random?: (byteLength: number) => Uint8Array;
};
