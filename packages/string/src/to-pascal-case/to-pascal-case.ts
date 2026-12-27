import { convertProgrammingCase } from "../utils/case-convert.util.js";
import type { ToPascalCaseArgumentsType } from "./to-pascal-case.type.js";

/**
 * Converts the text to pascal case (`FooBar`).
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords`. Separators are removed. An empty string stays empty. When
 * `keepConsecutiveUppercase` is `true`, an acronym such as `XML` stays in
 * uppercase. Nothing throws and no input is mutated.
 *
 * @decision A word that `mergeAmbiguousCharacters` starts with digits has its
 * capital after them, as in `2FactorAuth`, so `isPascalCase` accepts the result.
 * @example
 * toPascalCase("foo bar") // "FooBar"
 * toPascalCase("XMLHttpRequest") // "XmlHttpRequest"
 * toPascalCase({ text: "XMLHttpRequest", keepConsecutiveUppercase: true }) // "XMLHttpRequest"
 * toPascalCase({ text: "2 factor auth", mergeAmbiguousCharacters: true }) // "2FactorAuth"
 * @see {@link toCamelCase} Converts to camel case.
 * @see {@link toPascalSnakeCase} Converts to pascal snake case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link isPascalCase} Reports whether the text is already pascal case.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function toPascalCase(
    input: string | ToPascalCaseArgumentsType,
): string {
    return convertProgrammingCase(input, "pascal");
}
