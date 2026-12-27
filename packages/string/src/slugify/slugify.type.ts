export type SlugifyArgumentsType = {
    /** The text to turn into a slug. */
    text: string;
    /**
     * Text inserted for each run of characters that are not letters or
     * digits. An empty separator joins the runs with nothing between them.
     *
     * @defaultValue `"-"`
     */
    separator?: string;
    /**
     * When `true`, the slug is lowercased with the locale-independent
     * rules.
     *
     * @defaultValue true
     */
    lowerCase?: boolean;
    /**
     * Maximum number of graphemes kept from the start of the slug. When
     * omitted, the slug is not shortened. `0` produces an empty slug. `NaN`
     * and a negative length are `0`. The slice never cuts a grapheme, and
     * a trailing separator left by the slice is removed.
     *
     * @defaultValue The slug is not shortened.
     */
    maximumLength?: number;
};
