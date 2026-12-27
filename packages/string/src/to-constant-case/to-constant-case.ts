import { convertProgrammingCase } from "../utils/case-convert.util.js";
import type { ToConstantCaseArgumentsType } from "./to-constant-case.type.js";

/**
 * Converts the text to constant case (`FOO_BAR`).
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords` and are joined with underscores in upper case. An empty
 * string stays empty. Nothing throws and no input is mutated.
 *
 * @example
 * toConstantCase("foo bar") // "FOO_BAR"
 * toConstantCase("fooBar") // "FOO_BAR"
 * toConstantCase("XMLHttpRequest") // "XML_HTTP_REQUEST"
 * toConstantCase({ text: "V1.2", mergeAmbiguousCharacters: true }) // "V1_2"
 * @see {@link toSnakeCase} Converts to snake case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link isConstantCase} Reports whether the text is already constant case.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function toConstantCase(
    input: string | ToConstantCaseArgumentsType,
): string {
    return convertProgrammingCase(input, "constant");
}
