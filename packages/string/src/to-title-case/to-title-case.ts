import { readTextArguments } from "../utils/arguments.util.js";
import { writeTitleWords } from "../utils/case-join.util.js";
import {
    capitalizeFirst,
    readLocale,
    toUpperCaseIn,
} from "../utils/locale.util.js";
import { splitIntoWords } from "../utils/words.util.js";
import type { ToTitleCaseArgumentsType } from "./to-title-case.type.js";

const spaceExpression = /[\p{Z}\p{Cc}\s_]+/gu;
// Letters with periods between them, as in `U.S.A.`.
const initialsExpression =
    /(?<![\p{L}\p{M}])\p{L}(?:\.\p{L})+(?![\p{L}\p{M}])/gu;
// The whole of `e.g` or `i.e`, and not a part of longer initials.
const latinAbbreviationExpression =
    /(?<![\p{L}\p{M}\p{N}.])(?:e\.g|i\.e)(?!\.?[\p{L}\p{M}\p{N}])/giu;
// The first letter of a lowercase word that starts a hyphenated one.
const compoundStartExpression =
    /(?<![\p{L}\p{M}\p{N}'’.\-‐‑])\p{Ll}(?=[\p{Ll}\p{M}]*[-‐‑][\p{L}\p{N}])/gu;

/**
 * Converts the text to title case.
 *
 * The call takes the text itself or one arguments object.
 * `"capitalize-every-word"` capitalizes every word. `"apa"` and `"chicago"`
 * keep a small-word list lowercase unless the word is first or last, or starts a
 * hyphenated word, as in `In-Depth`.
 * `"chicago"` follows the 18th edition of The Chicago Manual of Style: the list
 * is the articles, `and`, `but`, `for`, `or`, `nor`, `to`, `as` and
 * prepositions of up to four letters, so `from` and `with` stay lowercase and
 * `If`, `So`, `Yet` and `About` are capitalized. A list cannot tell how a word
 * is used: `up` in `Wake Up Call` is lowercased, and `down`, `out` and `past`
 * are always capitalized. The first word of a subtitle is not treated as a
 * first word. Comparison uses the locale. Apostrophes are kept and digits stay
 * beside their letters, as in `2nd` and `90's`. Punctuation and symbols between
 * the words stay. Each run of whitespace and underscores becomes one space, and
 * none is left at the ends. No space is added, so `fooBar` becomes `Foobar`. A
 * part in lower case right after a dot stays so, as in `Next.js`. Initials such
 * as `U.S.A.` are written in capitals, except `e.g.` and `i.e.`, which stay as
 * written. With `keepCapitals`, a word with a capital after its first letter
 * stays as written. An empty string stays empty. Nothing throws and no input is
 * mutated.
 *
 * @decision Punctuation is kept, because a caller who title-cases a headline
 * expects only the letter case to change.
 * @decision No space is added at an inner capital, because `iPhone` and
 * `McDonald's` are one word of a headline. `toCapitalCase` splits `fooBar`.
 * @decision A lowercase letter after a dot inside a word stays, because `Next.js` and
 * `example.com` are written that way, and `e.g.` and `i.e.` are never capitalized.
 * @decision A small word that starts a hyphenated word is capitalized, and one
 * later in it is not, as in `State-of-the-Art`, because a hyphenated word reads as
 * one word of the title.
 * @example
 * toTitleCase("the lord of the rings") // "The Lord Of The Rings"
 * toTitleCase({ text: "the lord of the rings", style: "apa" }) // "The Lord of the Rings"
 * toTitleCase("don't stop") // "Don't Stop"
 * toTitleCase("Spider-Man: no way home") // "Spider-Man: No Way Home"
 * toTitleCase("getting started with next.js") // "Getting Started With Next.js"
 * toTitleCase({ text: "a man from the city", style: "chicago" }) // "A Man from the City"
 * toTitleCase({ text: "the iPhone from NASA", keepCapitals: true }) // "The iPhone From NASA"
 * @see {@link toCapitalCase} Splits `fooBar` and capitalizes every word.
 * @see {@link toSentenceCase} Capitalizes only the first grapheme.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link splitWords} Splits the text into words.
 */
export function toTitleCase(input: string | ToTitleCaseArgumentsType): string {
    const {
        text,
        locale,
        style = "capitalize-every-word",
        smallWords,
        keepCapitals = false,
    } = readTextArguments<ToTitleCaseArgumentsType>(input);
    const locales = readLocale(locale);
    // The split drops soft hyphens, so the words are looked up without them.
    const source = text.replaceAll("\u00ad", "");
    const words = splitIntoWords(source, {
        keepApostrophes: true,
        keepCapitals,
        ignoreCapitals: true,
    });

    const titleWords = writeTitleWords({
        words,
        locale: locales,
        style,
        smallWords,
        keepCapitals,
    });

    return replaceWords(source, words, titleWords)
        .replace(initialsExpression, (initials) =>
            /^(?:e\.g|i\.e)$/iu.test(initials)
                ? initials
                : toUpperCaseIn(initials, locales),
        )
        .replace(compoundStartExpression, (letter) =>
            capitalizeFirst(letter, locales),
        );
}

/**
 * Writes `titleWords` in the places `words` have in `source`. A word of `e.g.`
 * or `i.e.`, and one in lower case right after a dot, stays as it is.
 */
function replaceWords(
    source: string,
    words: readonly string[],
    titleWords: readonly string[],
): string {
    const abbreviationStarts = new Set(
        Array.from(source.matchAll(latinAbbreviationExpression), (match) => [
            match.index,
            match.index + 2,
        ]).flat(),
    );
    let result = "";
    let cursor = 0;
    words.forEach((word, index) => {
        const start = source.indexOf(word, cursor);
        const between = source.slice(cursor, start);
        result += between.replace(spaceExpression, " ");
        const isKept =
            abbreviationStarts.has(start) ||
            (index > 0 && between === "." && !/^\p{Lu}/u.test(word));
        result += isKept ? word : titleWords[index]!;
        cursor = start + word.length;
    });

    return (result + source.slice(cursor).replace(spaceExpression, " ")).trim();
}
