import type { LocaleType } from "@sgx4u/string";

/** One text that shares a word with the query. */
export type RankedTextType = {
    /** Index of the text in `texts`. */
    index: number;
    /** Okapi BM25 score. Higher is a better match. */
    score: number;
};

export type RankTextsArgumentsType = {
    /** Texts to rank, in the order that breaks ties. */
    texts: readonly string[];
    /** The query, split into words the same way as each text. */
    query: string;
    /**
     * How many matches to return.
     * A fraction is cut to a whole number, and a negative number or `NaN`
     * counts as `0`, which returns an empty array.
     *
     * @defaultValue Every match is returned.
     */
    limit?: number;
    /**
     * Locale passed to `Intl.Segmenter`. A tag `Intl` refuses is ignored.
     *
     * @defaultValue `"en"`
     */
    locale?: LocaleType;
    /**
     * Ignore Latin diacritics, so `e` matches `é`.
     *
     * @defaultValue true
     */
    ignoreDiacritics?: boolean;
    /**
     * Changes each word of the query and of the texts before they are compared,
     * such as `stemWord` of `@sgx4u/language`. It gets the word as
     * it is compared: in lower case and, unless `ignoreDiacritics` is `false`,
     * without Latin accents, so `für` arrives as `fur`. `""` drops the word, as
     * for a stop word.
     *
     * @defaultValue every word stays as it is
     */
    mapWord?: (word: string) => string;
};
