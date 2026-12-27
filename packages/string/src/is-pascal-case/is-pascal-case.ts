import { toPascalCase } from "../to-pascal-case/to-pascal-case.js";
import { isConvertedForm, removeDigits } from "../utils/case-check.util.js";
import { readFirstGrapheme } from "../utils/units.util.js";

const separatorExpression = /[\p{P}\p{Z}\s]/u;

/**
 * Reports whether the text is already pascal case.
 *
 * The text is pascal case when it is non-empty, has no punctuation or
 * whitespace, converting it produces the same string with some setting of
 * `keepConsecutiveUppercase` and `mergeAmbiguousCharacters`, and the first
 * grapheme other than a digit is an upper-case letter. Digits have no case:
 * a text also passes when it passes with its digits removed. So
 * `XMLHttpRequest`, `B2B` and `3DModel` pass. An empty string returns
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isPascalCase("FooBar") // true
 * isPascalCase("fooBar") // false
 * isPascalCase("XMLHttpRequest") // true
 * @see {@link toPascalCase} Converts text to pascal case.
 * @see {@link isCamelCase} Reports whether the text is already camel case.
 * @see {@link isTrainCase} Reports whether the text is already train case.
 */
export function isPascalCase(text: string): boolean {
    if (separatorExpression.test(text)) return false;
    if (!isConvertedForm({ text, convert: toPascalCase })) return false;

    const first = readFirstGrapheme(removeDigits(text));

    return first === first.toUpperCase() && first !== first.toLowerCase();
}
