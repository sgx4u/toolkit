import { getSimilarity } from "@sgx4u/string";
import type { SimilarityAlgorithmType } from "@sgx4u/string";
import type { ClosestMatchType } from "../types/closest-match.type.js";
import { removeInvisibleCharacters } from "./invisible-characters.util.js";
import { foldCase, foldLetterForms } from "./search-words.util.js";

/**
 * Scores each candidate against `text`, in list order.
 *
 * Composed and decomposed accented letters are equal, and so are full-width
 * and ordinary letters and digits, and curly and straight apostrophes.
 * Invisible characters such as a soft hyphen are not compared. A match keeps
 * the candidate as it was given.
 *
 * A candidate that `getSimilarity` finds too long to compare with `text` is
 * skipped.
 */
export function scoreCandidates({
    text,
    algorithm,
    minimumScore,
    candidates,
    ignoreCase,
}: {
    text: string;
    algorithm: SimilarityAlgorithmType;
    minimumScore: number;
    candidates: readonly string[];
    ignoreCase: boolean;
}): ClosestMatchType[] {
    const fold = (value: string): string => {
        const written = foldLetterForms(removeInvisibleCharacters(value));

        return ignoreCase ? foldCase(written) : written;
    };
    const first = fold(text);
    const matches: ClosestMatchType[] = [];
    for (const [index, candidate] of candidates.entries()) {
        const score = getSimilarity({
            first,
            second: fold(candidate),
            algorithm,
        });
        if (score !== undefined && score >= minimumScore) {
            matches.push({ text: candidate, index, score });
        }
    }

    return matches;
}
