import { splitSentences } from "../split-sentences/split-sentences.js";
import type { CountSentencesArgumentsType } from "./count-sentences.type.js";

/**
 * Counts sentences with the same split as `splitSentences`.
 *
 * The call takes the text itself or one arguments object. Empty text
 * returns 0. A malformed locale is ignored. Nothing throws and no input
 * is mutated.
 *
 * @example
 * countSentences("Hello. World.") // 2
 * countSentences("") // 0
 * @see {@link splitSentences} Returns the sentences this function counts.
 */
export function countSentences(
    input: string | CountSentencesArgumentsType,
): number {
    return splitSentences(input).length;
}
