export type HashStringArgumentsType = {
    /** Text to hash, by UTF-16 code units. */
    text: string;
    /**
     * Seed mixed into the hash. The default is `0`.
     *
     * @defaultValue 0
     */
    seed?: number;
};
