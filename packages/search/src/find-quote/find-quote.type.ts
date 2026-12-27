export type FindQuoteArgumentsType = {
    /** The passage to look for. */
    quote: string;
    /** The source text to look in. */
    text: string;
    /**
     * How similar a passage must be, from `0` to `1`, when the quote is not
     * there as written. The similarity is `1 - edits / length`: the edits are
     * the fewest insertions, deletions and substitutions of one character that
     * turn the passage into the quote, and the length is that of the quote,
     * both counted in UTF-16 code units after case, white space, quotes and
     * dashes are made alike, so a changed accent is one edit. `1` asks for the
     * quote as written, and a value above `1` or `NaN` gives `undefined`. A
     * passage that shares no character with the quote is never returned, even
     * at `0`. A quote longer than 2,000 code units, counted the same way, is
     * only looked for as written.
     *
     * @defaultValue `1`
     */
    minimumSimilarity?: number;
};

/** Where a quote is in the source, as a half-open span of UTF-16 code units. */
export type QuoteRangeType = {
    /** Index of the first code unit of the passage. */
    start: number;
    /** Index after the last code unit of the passage. */
    end: number;
    /**
     * `1` when the quote is there as written, and less for an approximate
     * passage, as `minimumSimilarity` describes.
     */
    similarity: number;
};
