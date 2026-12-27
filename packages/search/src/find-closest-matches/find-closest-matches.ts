import type { ClosestMatchType } from "../types/closest-match.type.js";
import { toCount } from "../utils/count.util.js";
import { scoreCandidates } from "../utils/score-candidates.util.js";
import type { FindClosestMatchesArgumentsType } from "./find-closest-matches.type.js";

/**
 * Returns the closest candidates, best first.
 *
 * An empty candidate list returns an empty array. A score below
 * `minimumScore` is skipped. A candidate whose comparison with `text` is
 * over the comparison bound, the two lengths in graphemes multiplying past
 * 16,000,000, is skipped. A tie keeps the earlier candidate
 * first. Both texts are compared by graphemes, without case unless
 * `ignoreCase` is `false`. Composed and decomposed accented letters are
 * equal, and so are full-width and ordinary letters and digits, and a
 * ligature such as `ﬁ` and its letters, and a curly apostrophe and a straight
 * one. Soft hyphens and other invisible characters are not compared. The
 * candidate list is not changed. Nothing throws.
 *
 * @decision A curly apostrophe, which phones type, equals a straight one.
 * @example
 * findClosestMatches({ text: "cat", candidates: ["car", "dog", "cab"], limit: 2 }).map((match) => match.text) // ["car", "cab"]
 * findClosestMatches({ text: "cat", candidates: [] }) // []
 * @see {@link findClosestMatch} Returns the single closest candidate.
 * @see {@link findFuzzyMatches} Ranks candidates by a command-palette query.
 */
export function findClosestMatches({
    text,
    candidates,
    algorithm = "jaro-winkler",
    minimumScore = 0,
    ignoreCase = true,
    limit = 5,
}: FindClosestMatchesArgumentsType): ClosestMatchType[] {
    const matches = scoreCandidates({
        text,
        algorithm,
        minimumScore,
        candidates,
        ignoreCase,
    });
    matches.sort((left, right) => right.score - left.score);

    return matches.slice(0, toCount(limit));
}
