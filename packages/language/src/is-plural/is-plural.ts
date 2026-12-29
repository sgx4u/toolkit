import { pluralForm, singularForm } from "../utils/inflection.util.js";

/**
 * Reports whether an English noun is plural.
 *
 * Uncountable words such as `sheep` and `news` are plural. Both plurals of a
 * noun that has two, such as `volcanos` and `volcanoes`, are accepted. Text of
 * only spaces and punctuation, such as an empty string, is not, nor is a
 * possessive in `'s`, such as `child's`. Comparison ignores case. Nothing
 * throws and the input is not mutated. A camelCase, PascalCase or snake_case
 * name is read by its last word. The word lists cover common words. A word they
 * do not know follows the regular rule.
 *
 * @decision The rules are English only, so there is no `locale` option.
 * @example
 * isPlural("cats") // true
 * isPlural("cat") // false
 * isPlural("sheep") // true
 * isPlural("") // false
 * @see {@link isSingular} Reports whether a noun is singular.
 * @see {@link pluralize} Returns the plural of a noun.
 * @see {@link singularize} Returns the singular of a noun.
 */
export function isPlural(text: string): boolean {
    if (/^[\s\p{P}]*$/u.test(text) || /['’]s$/iu.test(text)) return false;

    const word = text.toLowerCase();

    // The caller's casing is read, so that `MCUs` is seen as an acronym and
    // `userFeedback` as a name.
    return (
        word !== singularForm(text).toLowerCase() ||
        word === pluralForm(text).toLowerCase()
    );
}
