import { readTextArguments } from "../utils/arguments.util.js";
import { toCount } from "../utils/count.util.js";
import { stripDiacritics } from "../utils/diacritics.util.js";
import { splitSlugRuns } from "../utils/slug.util.js";
import { limitMarkRuns } from "../utils/normalize.util.js";
import { take } from "../take/take.js";
import type { SlugifyArgumentsType } from "./slugify.type.js";

/**
 * Builds a slug from letters and digits.
 *
 * The call takes the text itself or one arguments object. Diacritics of Latin
 * letters are removed first. When `lowerCase` is true, the locale-independent
 * lowercase form is used. An apostrophe before a letter and after a letter or a
 * digit is dropped, so `don't` gives `dont` and `90's` gives `90s`, and so is a
 * soft hyphen. A zero-width joiner or non-joiner inside a word stays and does
 * not split it. Each run of characters that are not Unicode letters or decimal
 * digits becomes one `separator`. Separators at either end are omitted. Hindi
 * and CJK letters stay; they are not rewritten to ASCII. An empty string stays
 * empty. Nothing throws and no input is mutated.
 * A run of more than 30 combining marks is cut to 30.
 *
 * @decision `ħ`, `ŧ` and `ŋ` become `h`, `t` and `ng`, as in `transliterate`.
 * @example
 * slugify("Café au lait") // "cafe-au-lait"
 * slugify("Hello, World!") // "hello-world"
 * slugify("Don't stop") // "dont-stop"
 * slugify({ text: "Hello World", separator: "_" }) // "hello_world"
 * @see {@link slugifyTransliterated} Builds a slug after mapping other scripts to Latin.
 * @see {@link removeDiacritics} Strips the Latin marks this function removes first.
 * @see {@link toFilename} Turns text into one safe file name.
 */
export function slugify(input: string | SlugifyArgumentsType): string {
    const {
        text,
        separator = "-",
        lowerCase = true,
        maximumLength,
    } = readTextArguments<SlugifyArgumentsType>(input);
    const composed = limitMarkRuns(text).normalize("NFC");
    const stripped = stripDiacritics(composed);
    const cased = lowerCase ? stripped.toLowerCase() : stripped;
    const runs = splitSlugRuns(cased);
    if (maximumLength === undefined) {
        return runs.join(separator);
    }

    return joinWithinLength(runs, separator, toCount(maximumLength));
}

/**
 * Joins `runs` and keeps at most `maximumLength` graphemes.
 *
 * A cut that falls inside a separator, or right after one, goes back to
 * the end of the run before it. A zero-width joiner at the cut is dropped.
 */
function joinWithinLength(
    runs: readonly string[],
    separator: string,
    maximumLength: number,
): string {
    const cut = take({ text: runs.join(separator), count: maximumLength });
    // A joiner that the cut leaves at the end joins nothing.
    const slug = cut.replace(/[\u200c\u200d]$/u, "");
    let runEnd = 0;
    for (const run of runs) {
        runEnd += run.length;
        if (slug.length <= runEnd + separator.length) {
            return slug.slice(0, runEnd);
        }

        runEnd += separator.length;
    }

    return slug;
}
