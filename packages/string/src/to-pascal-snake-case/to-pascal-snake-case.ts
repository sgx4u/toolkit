import { convertProgrammingCase } from "../utils/case-convert.util.js";
import type { ToPascalSnakeCaseArgumentsType } from "./to-pascal-snake-case.type.js";

/**
 * Converts the text to pascal snake case (`Foo_Bar`).
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords` and are joined with underscores, each word capitalized. An
 * empty string stays empty. When `keepConsecutiveUppercase` is `true`, an
 * acronym such as `ID` stays in uppercase. Nothing throws and no input is
 * mutated.
 *
 * @example
 * toPascalSnakeCase("foo bar") // "Foo_Bar"
 * toPascalSnakeCase("XMLHttpRequest") // "Xml_Http_Request"
 * toPascalSnakeCase({ text: "userID", keepConsecutiveUppercase: true }) // "User_ID"
 * @see {@link toPascalCase} Converts to pascal case.
 * @see {@link toTrainCase} Converts to train case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function toPascalSnakeCase(
    input: string | ToPascalSnakeCaseArgumentsType,
): string {
    return convertProgrammingCase(input, "pascal-snake");
}
