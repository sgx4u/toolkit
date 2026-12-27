/** The arguments of `hashJson`. */
export type HashJsonArgumentsType = {
    /** The value to hash. */
    value: unknown;
    /**
     * The digest to use.
     *
     * @defaultValue "SHA-256"
     */
    algorithm?: "SHA-256" | "SHA-384" | "SHA-512";
};
