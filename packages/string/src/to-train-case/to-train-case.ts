import { convertProgrammingCase } from "../utils/case-convert.util.js";
import type { ToTrainCaseArgumentsType } from "./to-train-case.type.js";

/**
 * Converts the text to train case (`Foo-Bar`), the HTTP header form.
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords` and are joined with hyphens, each word capitalized. An empty
 * string stays empty. When `keepConsecutiveUppercase` is `true`, an acronym
 * such as `ID` stays in uppercase. Nothing throws and no input is mutated.
 *
 * @example
 * toTrainCase("foo bar") // "Foo-Bar"
 * toTrainCase("XMLHttpRequest") // "Xml-Http-Request"
 * toTrainCase({ text: "userID", keepConsecutiveUppercase: true }) // "User-ID"
 * @see {@link toKebabCase} Converts to kebab case.
 * @see {@link toPascalSnakeCase} Converts to pascal snake case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link isTrainCase} Reports whether the text is already train case.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function toTrainCase(input: string | ToTrainCaseArgumentsType): string {
    return convertProgrammingCase(input, "train");
}
