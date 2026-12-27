import { toKebabCase } from "../to-kebab-case/to-kebab-case.js";
import { isConvertedForm } from "../utils/case-check.util.js";

/**
 * Reports whether the text is already kebab case.
 *
 * The text is kebab case when it is non-empty and each word between hyphens is
 * non-empty and converting it produces the same word with some setting of
 * `mergeAmbiguousCharacters`. Each word may use its own setting. Digits have no
 * case: a word also passes when it passes with its digits removed. So
 * `h1-title`, `h-1` and `md5-hash` all pass. An empty string returns `false`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * isKebabCase("xml-http-request") // true
 * isKebabCase("fooBar") // false
 * isKebabCase("foo") // true
 * isKebabCase("md5-hash") // true
 * @see {@link toKebabCase} Converts text to kebab case.
 * @see {@link isSnakeCase} Reports whether the text is already snake case.
 * @see {@link isTrainCase} Reports whether the text is already train case.
 */
export function isKebabCase(text: string): boolean {
    return isConvertedForm({
        text,
        separator: "-",
        convert: toKebabCase,
    });
}
