import { singularForm } from "../utils/inflection.util.js";

/**
 * Reports whether an English noun is singular.
 *
 * Uncountable words such as `sheep` and `news` are singular. Text of only
 * spaces and punctuation, such as an empty string, is not. A possessive, such as
 * `child's` or `boys'`, is singular, as `singularize` leaves it. Comparison
 * ignores case. Nothing throws and the input is not mutated.
 * A camelCase, PascalCase or snake_case name is read by its last word.
 * The word lists cover common words. A word they do not know follows the
 * regular rule.
 *
 * @decision The rules are English only, so there is no `locale` option.
 * @example
 * isSingular("cat") // true
 * isSingular("cats") // false
 * isSingular("sheep") // true
 * isSingular("") // false
 * @see {@link isPlural} Reports whether a noun is plural.
 * @see {@link pluralize} Returns the plural of a noun.
 * @see {@link singularize} Returns the singular of a noun.
 */
export function isSingular(text: string): boolean {
    if (/^[\s\p{P}]*$/u.test(text)) return false;

    const singular = singularForm(text);

    return text.toLowerCase() === singular.toLowerCase();
}
