export type ParseBooleanArgumentsType = {
    /** The value to read. */
    value: unknown;
    /**
     * A language tag such as `"fr"` or `"hi-IN"`. Its language adds that
     * language's yes and no words. An unknown language adds none,
     * and neither does `null`, which a missing query parameter gives.
     */
    locale?: string | null;
    /**
     * Extra words that mean `true`, trimmed and lower-cased before they are
     * compared.
     *
     * @defaultValue `[]`
     */
    truthyWords?: readonly string[];
    /**
     * Extra words that mean `false`, trimmed and lower-cased before they are
     * compared.
     *
     * @defaultValue `[]`
     */
    falsyWords?: readonly string[];
    /**
     * Returned when the value is not recognised.
     *
     * @defaultValue undefined
     */
    fallback?: boolean;
};
