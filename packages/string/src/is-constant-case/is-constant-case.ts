import { toConstantCase } from "../to-constant-case/to-constant-case.js";
import { isConvertedForm } from "../utils/case-check.util.js";

/**
 * Reports whether the text is already constant case.
 *
 * The text is constant case when it is non-empty and each word between
 * underscores is non-empty and converting it produces the same word with some
 * setting of `mergeAmbiguousCharacters`. Each word may use its own setting.
 * Digits have no case: a word also passes when it passes with its digits
 * removed. So `SHA256`, `K8S_NAMESPACE` and `E2E_TESTS` pass. An empty string
 * returns `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isConstantCase("FOO_BAR") // true
 * isConstantCase("foo_bar") // false
 * isConstantCase("SHA256") // true
 * @see {@link toConstantCase} Converts text to constant case.
 * @see {@link isSnakeCase} Reports whether the text is already snake case.
 * @see {@link isUpperCase} Reports whether the text is already upper case.
 */
export function isConstantCase(text: string): boolean {
    return isConvertedForm({
        text,
        separator: "_",
        convert: toConstantCase,
    });
}
