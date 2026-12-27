import { convertProgrammingCase } from "../utils/case-convert.util.js";
import type { ToCamelCaseArgumentsType } from "./to-camel-case.type.js";

/**
 * Converts the text to camel case (`fooBar`).
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords`. Separators are removed. The first word that is not only digits
 * is in lower case. An empty string stays empty. When `keepConsecutiveUppercase`
 * is `true`, an acronym such as `ID` stays in uppercase. When
 * `mergeAmbiguousCharacters` is `true`, `user 2 fa` becomes `user2fa`. Nothing
 * throws and no input is mutated.
 *
 * @decision A name that starts with digits goes on in lower case, as in
 * `3dModel`, so `isCamelCase` accepts the result.
 * @example
 * toCamelCase("foo bar") // "fooBar"
 * toCamelCase("XMLHttpRequest") // "xmlHttpRequest"
 * toCamelCase("userID") // "userId"
 * toCamelCase("3D model") // "3dModel"
 * toCamelCase({ text: "userID", keepConsecutiveUppercase: true }) // "userID"
 * toCamelCase({ text: "user 2 fa", mergeAmbiguousCharacters: true }) // "user2fa"
 * @see {@link toPascalCase} Converts to pascal case.
 * @see {@link toSnakeCase} Converts to snake case.
 * @see {@link toKebabCase} Converts to kebab case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link isCamelCase} Reports whether the text is already camel case.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function toCamelCase(input: string | ToCamelCaseArgumentsType): string {
    return convertProgrammingCase(input, "camel");
}
