import { convertProgrammingCase } from "../utils/case-convert.util.js";
import type { ToKebabCaseArgumentsType } from "./to-kebab-case.type.js";

/**
 * Converts the text to kebab case (`foo-bar`).
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords` and are joined with hyphens in lower case. An empty string
 * stays empty. Nothing throws and no input is mutated.
 *
 * @example
 * toKebabCase("foo bar") // "foo-bar"
 * toKebabCase("XMLHttpRequest") // "xml-http-request"
 * toKebabCase("v1.2") // "v-1-2"
 * @see {@link toSnakeCase} Converts to snake case.
 * @see {@link toTrainCase} Converts to train case.
 * @see {@link toDotCase} Converts to dot case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link isKebabCase} Reports whether the text is already kebab case.
 * @see {@link splitWords} Splits the text into the words this function joins.
 * @see {@link toCamelCase} Converts to camel case.
 */
export function toKebabCase(input: string | ToKebabCaseArgumentsType): string {
    return convertProgrammingCase(input, "kebab");
}
