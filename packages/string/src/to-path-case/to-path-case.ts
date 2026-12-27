import { convertProgrammingCase } from "../utils/case-convert.util.js";
import type { ToPathCaseArgumentsType } from "./to-path-case.type.js";

/**
 * Converts the text to path case (`foo/bar`).
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords` and are joined with slashes in lower case. An empty string
 * stays empty. Nothing throws and no input is mutated.
 *
 * @example
 * toPathCase("foo bar") // "foo/bar"
 * toPathCase("fooBar") // "foo/bar"
 * toPathCase("XMLHttpRequest") // "xml/http/request"
 * @see {@link toDotCase} Converts to dot case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function toPathCase(input: string | ToPathCaseArgumentsType): string {
    return convertProgrammingCase(input, "path");
}
