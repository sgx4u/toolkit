/**
 * One candidate from a closest-match search.
 *
 * `score` is 0 to 1. A higher score is closer. `index` is the position
 * in the candidate list that was passed in.
 */
export type ClosestMatchType = {
    /** The candidate text. */
    text: string;
    /** Index of `text` in the candidate list. */
    index: number;
    /** Similarity from 0 to 1. Higher is closer. */
    score: number;
};
