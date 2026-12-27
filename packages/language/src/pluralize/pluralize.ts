import { readTextArguments } from "../utils/arguments.util.js";
import { pluralForm, singularForm } from "../utils/inflection.util.js";
import type { PluralizeArgumentsType } from "./pluralize.type.js";

/**
 * Returns the English singular or plural of a noun.
 *
 * The call takes the noun itself or one arguments object. The word is reduced
 * to a singular before it is pluralized, so a plural input is not pluralized
 * twice. Uncountable words, compounds that end in one such as `miniseries`, and
 * possessives such as `child's` stay the same. A hyphenated word inflects its
 * last part as that word alone, so `zip-tie` gives `zip-ties`, but a compound
 * such as `mother-in-law` or `passer-by` inflects its first word, as does
 * `man-of-war`, and `drive-by` takes an `s`. In a phrase the last word is
 * inflected, so `air traffic` stays the same. In an `X of Y` phrase the noun
 * before ` of ` is inflected, such as `cups of coffee`, but `out of` names no
 * noun, so `out of stock item` gives `out of stock items`. Spaces and
 * punctuation after the noun are kept. A camelCase, PascalCase or snake_case
 * name inflects its last word and keeps the rest, so `userMovie` gives
 * `userMovies` and `order_box` gives `order_boxes`. A name in small letters
 * with no `_` is read as one word. An acronym is kept whole: a word in capitals
 * with a digit or without a vowel (`3D`, `VPS`), a common one with a vowel
 * (`API`, `AWS`), short parts joined by `&` or `/` (`Q&A`, `CI/CD`), or a word
 * with small letters that ends in a capital `S` (`SaaS`). A capital `S` that
 * ends one is a letter of it, so only a small `s` or `es` marks its plural. It
 * takes a small `s`, or `es` after `S`, `X` or `Z`. Another word in capitals is
 * read as a shouted word and stays in capitals. Capitals with dots,
 * such as `M.D.`, and a single capital letter, as in `grade As`, take a small
 * `s` too. The word lists cover common words. A word they do not know follows
 * the regular rule. An empty text returns `""`. Nothing throws and the input is
 * not mutated.
 *
 * @decision The rules are English only, so there is no `locale` option.
 * @decision `data` is unchanging, so a count of 1 also gives `data`. `datum`
 * still gives `data`.
 * @example
 * pluralize("city") // "cities"
 * pluralize({ text: "child", count: 1 }) // "child"
 * pluralize({ text: "child", count: 2 }) // "children"
 * pluralize({ text: "hour", count: 1.5 }) // "hours"
 * pluralize("sheep") // "sheep"
 * pluralize("cup of coffee") // "cups of coffee"
 * pluralize("userMovie") // "userMovies"
 * pluralize("order_box") // "order_boxes"
 * pluralize("black-sheep") // "black-sheep"
 * pluralize("URL") // "URLs"
 * pluralize("3D") // "3Ds"
 * pluralize("VPS") // "VPSes"
 * pluralize("REST API") // "REST APIs"
 * pluralize("vCPU") // "vCPUs"
 * @see {@link singularize} Returns the singular.
 * @see {@link isPlural} Reports whether a noun is plural.
 * @see {@link isSingular} Reports whether a noun is singular.
 * @see {@link getIndefiniteArticle} Chooses `a` or `an` for a word.
 */
export function pluralize(input: string | PluralizeArgumentsType): string {
    const { text, count = 2 } =
        readTextArguments<PluralizeArgumentsType>(input);
    if (Math.abs(count) === 1) return singularForm(text);

    return pluralForm(text);
}
