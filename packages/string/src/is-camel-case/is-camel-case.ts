import { toCamelCase } from "../to-camel-case/to-camel-case.js";
import { isConvertedForm, removeDigits } from "../utils/case-check.util.js";
import { readFirstGrapheme } from "../utils/units.util.js";

const separatorExpression = /[\p{P}\p{Z}\s]/u;

/**
 * Reports whether the text is already camel case.
 *
 * The text is camel case when it is non-empty, has no punctuation or
 * whitespace, converting it produces the same string with some setting of
 * `keepConsecutiveUppercase` and `mergeAmbiguousCharacters`, and the first
 * grapheme other than a digit is a lower-case letter. Digits have no case:
 * a text also passes when it passes with its digits removed. So `userID`,
 * `enableE2E` and `3dModel` pass. An empty string returns `false`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * isCamelCase("fooBar") // true
 * isCamelCase("FooBar") // false
 * isCamelCase("userID") // true
 * @see {@link toCamelCase} Converts text to camel case.
 * @see {@link isPascalCase} Reports whether the text is already pascal case.
 * @see {@link isSnakeCase} Reports whether the text is already snake case.
 */
export function isCamelCase(text: string): boolean {
    if (separatorExpression.test(text)) return false;
    if (!isConvertedForm({ text, convert: toCamelCase })) return false;

    const first = readFirstGrapheme(removeDigits(text));

    return first === first.toLowerCase() && first !== first.toUpperCase();
}
