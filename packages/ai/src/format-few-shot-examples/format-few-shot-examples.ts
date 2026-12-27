import { escapeTags } from "../utils/escape.util.js";
import type { FewShotExampleType } from "./format-few-shot-examples.type.js";

/**
 * Writes input and output examples as tagged blocks of one shape.
 *
 * The texts are escaped as `wrapUntrustedText` escapes them, so an example
 * taken from user data cannot close its tag: a `<` that can start a tag is
 * written `&lt;`, in outputs too. No examples give `""`. This lowers the risk
 * of prompt injection and does not remove it.
 *
 * @example
 * formatFewShotExamples([{ input: "2+2", output: "4" }])
 * // "<examples>\n<example>\n<input>\n2+2\n</input>\n<output>\n4\n</output>\n</example>\n</examples>"
 * @see {@link wrapUntrustedText} Wraps one text in a tag.
 */
export function formatFewShotExamples(
    examples: readonly FewShotExampleType[],
): string {
    if (examples.length === 0) return "";

    const blocks = examples.map(
        ({ input, output }) =>
            `<example>\n<input>\n${escapeTags(input)}\n</input>\n<output>\n${escapeTags(output)}\n</output>\n</example>`,
    );

    return `<examples>\n${blocks.join("\n")}\n</examples>`;
}
