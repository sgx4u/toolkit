/** Options of {@link createToken}. */
export type CreateTokenArgumentsType = {
    /**
     * Random bytes in the token, from 1 to 65536.
     *
     * @defaultValue 32
     */
    byteLength?: number;
    /**
     * How the bytes are written: URL-safe Base64 without padding, or lowercase
     * hex.
     *
     * @defaultValue "base64url"
     */
    encoding?: "base64url" | "hex";
    /**
     * Gives that many random bytes; fewer throw a `RangeError`. Set it only for
     * results that repeat, as in a test.
     *
     * @defaultValue `crypto.getRandomValues`
     */
    random?: (byteLength: number) => Uint8Array;
};
