import type { PromptResultType } from "../types/prompt.type.js";
import { runPrompt } from "../utils/prompt-session.util.js";
import { createTextView } from "../utils/text-view.util.js";
import type { PromptPasswordArgumentsType } from "./prompt-password.type.js";

/**
 * Asks for one line of text that does not show.
 *
 * The line is edited as in `promptText`, with `*` for each grapheme. The line
 * that stays on the screen always has eight `*`, so it does not tell the
 * length. The value is in the result only: it is never written to the output
 * or put into a message of the package. The result and the endings are those
 * of `promptText`.
 *
 * @returns `success` with the text, or the `reason` and a `message`.
 * @throws `Error` when the input or the output is in use by another prompt, a
 * spinner or a progress bar. An error that `validate` throws or rejects with
 * is passed on.
 * @example
 * await promptPassword({ question: "Token" });
 * // "abc" Enter → { success: true, value: "abc" }, leaves "√ Token: ********"
 * @see {@link promptText} Asks for text that shows.
 */
export async function promptPassword(
    input: PromptPasswordArgumentsType,
): Promise<PromptResultType<string>> {
    return runPrompt({
        functionName: "promptPassword",
        options: input,
        view: createTextView({ defaultValue: "", isHidden: true }),
        validate: input.validate,
    });
}
