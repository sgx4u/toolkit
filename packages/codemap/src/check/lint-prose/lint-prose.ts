import type { CodemapConfigType } from "../../config/load-config/load-config.type.js";
import { splitSentences } from "../split-sentences/split-sentences.js";

/**
 * Checks one note field against the prose rules: one sentence, at most
 * `maxSentenceLength` characters, and none of the `forbid` texts. A `;` between
 * two letters is prose, and `if (` counts only where `if` is a whole word.
 */
export function lintProse(options: {
    text: string;
    prose: CodemapConfigType["prose"];
}): string[] {
    const { prose } = options;
    const text = options.text.trim();
    const reasons: string[] = [];

    const { length } = [...text];
    if (length > prose.maxSentenceLength) {
        reasons.push(
            `${length} characters, at most ${prose.maxSentenceLength} allowed`,
        );
    }

    const sentences = splitSentences(text).length;
    if (sentences > 1) {
        reasons.push(`${sentences} sentences, only one allowed`);
    }

    for (const forbidden of prose.forbid) {
        if (isFound(text, forbidden)) {
            reasons.push(`contains "${forbidden}"`);
        }
    }

    return reasons;
}

/**
 * Whether a text holds a forbidden one, leaving out the uses that are prose.
 */
function isFound(text: string, forbidden: string): boolean {
    if (forbidden === "if (") {
        // Not the end of a word, as in "a motif (colour)".
        return /(?<![\p{L}\p{M}\p{N}_])if \(/u.test(text);
    }

    const searched =
        forbidden === ";"
            ? text.replaceAll(/(?<=\p{L}); (?=\p{L})/gu, " ")
            : text;

    return searched.includes(forbidden);
}
