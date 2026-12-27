import { convertProgrammingCase } from "../utils/case-convert.util.js";
import type { ToSnakeCaseArgumentsType } from "./to-snake-case.type.js";

/**
 * Converts the text to snake case (`foo_bar`).
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords` and are joined with underscores in lower case. An empty string
 * stays empty. An apostrophe inside a word is dropped, so `don't stop` becomes
 * `dont_stop`. Nothing throws and no input is mutated.
 *
 * @example
 * toSnakeCase("foo bar") // "foo_bar"
 * toSnakeCase("v1.2") // "v_1_2"
 * toSnakeCase("don't stop") // "dont_stop"
 * toSnakeCase({ text: "v1.2", mergeAmbiguousCharacters: true }) // "v1_2"
 * @see {@link toKebabCase} Converts to kebab case.
 * @see {@link toConstantCase} Converts to constant case.
 * @see {@link toCamelCase} Converts to camel case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link isSnakeCase} Reports whether the text is already snake case.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function toSnakeCase(input: string | ToSnakeCaseArgumentsType): string {
    return convertProgrammingCase(input, "snake");
}
