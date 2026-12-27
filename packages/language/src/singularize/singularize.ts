import { singularForm } from "../utils/inflection.util.js";

/**
 * Returns the English singular of a noun.
 *
 * Uncountable words and compounds that end in one, such as `miniseries`, stay
 * the same. A hyphenated word reads its last part as that word alone, so
 * `zip-ties` gives `zip-tie`, but a compound such as `mothers-in-law` or
 * `passers-by` reads its first word. In a phrase the last word is read, or the
 * noun before ` of ` in an `X of Y` phrase, unless that is `out of`.
 * A camelCase, PascalCase or snake_case name reads its last word and keeps the
 * rest. A name in small letters with no `_` is read as one word. Spaces and
 * punctuation after the noun are kept, as is the caller's casing. A possessive
 * such as `child's` stays. A noun written for either number, such as `file(s)`, loses the
 * brackets and what they hold. An empty text returns `""`.
 * An acronym is kept whole: a word in capitals with a digit or without a
 * vowel (`3D`, `VPS`), a common one with a vowel (`API`, `AWS`), short parts
 * joined by `&` or `/` (`Q&A`, `CI/CD`), capitals with dots (`M.D.`), or a word
 * with small letters that ends in a capital `S` (`SaaS`). A capital `S` that ends one is a letter of it, so
 * only a small `s` or `es` marks its plural.
 * Another word in capitals is read as a shouted word, so `CATS` gives `CAT`.
 * The word lists cover common words. A word they do not know follows the
 * regular rule.
 * Nothing throws and the input is not mutated.
 *
 * @decision The rules are English only, so there is no `locale` option.
 * @decision `data` stays `data`, because names such as `userData` are not read
 * as many `userDatum`.
 * @example
 * singularize("cities") // "city"
 * singularize("people") // "person"
 * singularize("sheep") // "sheep"
 * singularize("points of view") // "point of view"
 * singularize("userMovies") // "userMovie"
 * singularize("order_boxes") // "order_box"
 * singularize("zip-ties") // "zip-tie"
 * singularize("file(s)") // "file"
 * singularize("APIs") // "API"
 * singularize("SaaS") // "SaaS"
 * singularize("vCPUs") // "vCPU"
 * @see {@link pluralize} Returns the plural, or the singular when the count is 1.
 * @see {@link isPlural} Reports whether a noun is plural.
 * @see {@link isSingular} Reports whether a noun is singular.
 * @see {@link getIndefiniteArticle} Chooses `a` or `an` for a word.
 */
export function singularize(text: string): string {
    return singularForm(text);
}
