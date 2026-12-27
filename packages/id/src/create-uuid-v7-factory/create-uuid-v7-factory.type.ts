/** Options of {@link createUuidV7Factory}. */
export type CreateUuidV7FactoryArgumentsType = {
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
