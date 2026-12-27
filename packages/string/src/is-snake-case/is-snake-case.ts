import { toSnakeCase } from "../to-snake-case/to-snake-case.js";
import { isConvertedForm } from "../utils/case-check.util.js";

/**
 * Reports whether the text is already snake case.
 *
 * The text is snake case when it is non-empty and each word between underscores
 * is non-empty and converting it produces the same word with some setting of
 * `mergeAmbiguousCharacters`. Each word may use its own setting. Digits have no
 * case: a word also passes when it passes with its digits removed. So `sha256`,
 * `x86_64` and `md5_hash` pass. An empty string returns `false`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * isSnakeCase("foo_bar") // true
 * isSnakeCase("fooBar") // false
 * isSnakeCase("sha256") // true
 * isSnakeCase("md5_hash") // true
 * @see {@link toSnakeCase} Converts text to snake case.
 * @see {@link isCamelCase} Reports whether the text is already camel case.
 * @see {@link isKebabCase} Reports whether the text is already kebab case.
 * @see {@link isConstantCase} Reports whether the text is already constant case.
 */
export function isSnakeCase(text: string): boolean {
    return isConvertedForm({
        text,
        separator: "_",
        convert: toSnakeCase,
    });
}
