/**
 * A half-open span of `text`, in UTF-16 code units, covering one run of
 * matched characters.
 */
export type FuzzyMatchRangeType = {
    /** Index of the first code unit of the run. */
    start: number;
    /** Index after the last code unit of the run. */
    end: number;
};

/**
 * One candidate that contains the query characters in order.
 *
 * A higher `score` is a better match. `index` is the position in the
 * candidate list that was passed in.
 */
export type FuzzyMatchType = {
    /** The candidate text. */
    text: string;
    /** Index of `text` in the candidate list. */
    index: number;
    /** Rank of the match. Higher is better. */
    score: number;
    /** Matched runs of `text`, in order, for highlighting. */
    ranges: FuzzyMatchRangeType[];
};

export type FindFuzzyMatchesArgumentsType = {
    /**
     * Characters that must appear in order in a candidate. A space is one of
     * them. An empty query matches every candidate.
     */
    query: string;
    /** Candidates in the order they should break ties. */
    candidates: readonly string[];
    /**
     * How many matches to return.
     *
     * A fraction is cut to a whole number, and a negative number or `NaN`
     * counts as `0`, which returns an empty array.
     *
     * @defaultValue Every match is returned.
     */
    limit?: number;
    /**
     * Ignore case.
     *
     * @defaultValue true
     */
    ignoreCase?: boolean;
    /**
     * Ignore Latin diacritics, so `e` matches `é`.
     *
     * @defaultValue true
     */
    ignoreDiacritics?: boolean;
};
