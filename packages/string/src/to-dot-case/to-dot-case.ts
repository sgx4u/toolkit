import { convertProgrammingCase } from "../utils/case-convert.util.js";
import type { ToDotCaseArgumentsType } from "./to-dot-case.type.js";

/**
 * Converts the text to dot case (`foo.bar`).
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords` and are joined with dots in lower case. An empty string
 * stays empty. Nothing throws and no input is mutated.
 *
 * @example
 * toDotCase("foo bar") // "foo.bar"
 * toDotCase("fooBar") // "foo.bar"
 * toDotCase("XMLHttpRequest") // "xml.http.request"
 * @see {@link toPathCase} Converts to path case.
 * @see {@link toKebabCase} Converts to kebab case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function toDotCase(input: string | ToDotCaseArgumentsType): string {
    return convertProgrammingCase(input, "dot");
}
