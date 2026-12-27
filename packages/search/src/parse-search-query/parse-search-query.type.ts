/** One term of a search box, in the order it was typed. */
export type SearchQueryTermType = {
    /** The term without quotes, a leading `-`, or a `field:` prefix. */
    text: string;
    /** Whether the term was written in quotes. */
    isPhrase: boolean;
    /** Whether the term was written with a leading `-`. */
    isExcluded: boolean;
    /**
     * The field name, when the term was written as `field:value`: as typed,
     * or as `fields` has it.
     */
    field?: string;
};

export type ParseSearchQueryArgumentsType = {
    /** The text of the search box. */
    text: string;
    /**
     * Field names that `field:value` may use, compared without case. When
     * omitted, any name of ASCII letters, digits, `_` and `-` is a field,
     * except that `http://x` and `10:30` stay words.
     */
    fields?: readonly string[];
};
