export type ParseBooleanArgumentsType = {
    /** The value to read. */
    value: unknown;
    /**
     * A language tag such as `"fr"` or `"hi-IN"`. Its language adds that
     * language's yes and no words. An unknown language adds none.
     */
    locale?: string;
    /** Extra words that mean `true`. */
    truthyWords?: readonly string[];
    /** Extra words that mean `false`. */
    falsyWords?: readonly string[];
    /**
     * Returned when the value is not recognised.
     *
     * @defaultValue undefined
     */
    fallback?: boolean;
};
