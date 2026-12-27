import { readTextArguments } from "../utils/arguments.util.js";
import { readLocale } from "../utils/locale.util.js";
import { splitSentenceTexts } from "../utils/prose.util.js";
import type { SplitSentencesArgumentsType } from "./split-sentences.type.js";

/**
 * Splits text into sentences with `Intl.Segmenter` and trims each one.
 *
 * The call takes the text itself or one arguments object. Empty segments are
 * dropped, so empty text and text that is only whitespace give `[]`. Without a
 * locale, or with a tag `Intl` refuses, the segmenter uses `"en"`. No sentence
 * ends after a title or a common abbreviation of English, German, Spanish,
 * French, Italian, Dutch or Portuguese, after an initial, or inside a form such
 * as `U.S.`, except where a line ends or, for all but titles, a common opening
 * word such as `He` follows. An opening bracket or quote written right before a
 * sentence stays with that sentence, and a closing one stays with the sentence
 * it ends, also after a space or a no-break space as French writes it. The
 * result is a separate array. Nothing throws and no input is mutated.
 *
 * @example
 * splitSentences("Hello. World.") // ["Hello.", "World."]
 * splitSentences("Dr. Ada lives in the U.S. She codes.") // ["Dr. Ada lives in the U.S.", "She codes."]
 * splitSentences("他说：“好。”“走吧。”") // ["他说：“好。”", "“走吧。”"]
 * splitSentences("« Oui. » « Non. »") // ["« Oui. »", "« Non. »"]
 * splitSentences("") // []
 * splitSentences("   ") // []
 * @see {@link iterateSentences} Gives the same sentences as text arrives.
 * @see {@link countSentences} Counts the sentences of the same split.
 * @see {@link countWords} Counts the words of the same prose.
 */
export function splitSentences(
    input: string | SplitSentencesArgumentsType,
): string[] {
    const { text, locale } =
        readTextArguments<SplitSentencesArgumentsType>(input);

    return splitSentenceTexts(text, readLocale(locale));
}
