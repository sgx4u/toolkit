/**
 * A reading-time estimate.
 *
 * `minutes` is `words / wordsPerMinute` and may be fractional. `words`
 * uses the same word split as `countWords`.
 */
export type ReadingTimeType = {
    /** Word count divided by the chosen words per minute. */
    minutes: number;
    /** Word count, as `countWords` counts it. */
    words: number;
};
