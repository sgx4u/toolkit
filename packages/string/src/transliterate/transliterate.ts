import { readTextArguments } from "../utils/arguments.util.js";
import { readLocale } from "../utils/locale.util.js";
import { transliterateText } from "../utils/transliteration.util.js";
import type { TransliterateArgumentsType } from "./transliterate.type.js";

/**
 * Maps text to Latin letters.
 *
 * The call takes the text itself or one arguments object. Latin, Greek,
 * Cyrillic, Arabic, Hebrew, and Devanagari are mapped. Cyrillic covers the
 * letters of Russian, Ukrainian, Belarusian, Serbian, Macedonian, Kazakh,
 * Kyrgyz, Tajik and Mongolian, and Arabic script those of Arabic, Persian and
 * Urdu. Each letter has one Latin spelling whatever the language, and vowels
 * that the Arabic or Hebrew script leaves unwritten are not added. A word in
 * capitals stays in capitals where one letter takes several Latin ones. A
 * German locale (`de`) maps `ä` to `ae`, `ö` to `oe`, `ü` to `ue`, and `ß` to
 * `ss` before that table, so the umlaut is not reduced to a single vowel.
 * Devanagari is written as names are commonly spelled without marks, with `a`,
 * `i` and `u` for short and long vowels alike, so `भारत` is `bharat`. A
 * consonant without a vowel sign gets its `a` where Hindi speaks it: not at the
 * end of a word (except `य`, `र`, `ण` or `व` after another consonant, as in
 * `कृष्ण`, `krishna`), and not between a vowel and a consonant that has its own
 * (`नागपुर`, `nagpur`). These rules follow sound, so a name that is by custom
 * spelled another way, such as `गुजरात` (`gujrat`), comes out as it sounds. Other
 * diacritics are dropped, and so is a zero-width joiner between two Latin
 * letters. Unmapped characters stay in place. The result is in NFC. A malformed
 * locale is ignored. Nothing throws and no input is mutated.
 * A run of more than 30 combining marks is cut to 30.
 *
 * @example
 * transliterate("Äpfel") // "Apfel"
 * transliterate({ text: "Äpfel", locale: "de" }) // "Aepfel"
 * transliterate("Привет") // "Privet"
 * transliterate("हिन्दी") // "hindi"
 * transliterate("ЩУКА") // "SHCHUKA"
 * transliterate("کتاب") // "ktab"
 * @see {@link slugifyTransliterated} Builds a slug from this mapping.
 * @see {@link removeDiacritics} Strips Latin marks and leaves other scripts.
 */
export function transliterate(
    input: string | TransliterateArgumentsType,
): string {
    const { text, locale } =
        readTextArguments<TransliterateArgumentsType>(input);

    return transliterateText(text, readLocale(locale));
}
