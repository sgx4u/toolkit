import type { PromptResultType } from "../types/prompt.type.js";
import { runPrompt } from "../utils/prompt-session.util.js";
import { cleanText } from "../utils/terminal.util.js";
import { createTextView } from "../utils/text-view.util.js";
import type { PromptTextArgumentsType } from "./prompt-text.type.js";

/**
 * Asks for one line of text.
 *
 * Left, Right, Home, End, Backspace and Delete edit the line by graphemes,
 * and Ctrl+U deletes what is before the cursor. Enter submits the text as
 * typed, without trimming, or `defaultValue` when the field is empty. Control
 * characters are left out and a tab is a space. A field holds at most 10,000
 * UTF-16 code units: more input is ignored, an error shows, and Enter does
 * nothing until text is deleted.
 *
 * Ctrl+C, and Ctrl+D on an empty field, give the reason `"cancelled"`, the
 * signal gives `"aborted"`, an input that ends or fails gives `"inputEnded"`,
 * and without a terminal or in CI the result is `"notInteractive"` with
 * nothing drawn.
 *
 * @returns `success` with the text, or the `reason` and a `message`.
 * @throws `Error` when the input or the output is in use by another prompt, a
 * spinner or a progress bar. An error that `validate` throws or rejects with
 * is passed on.
 * @example
 * await promptText({ question: "Project name", defaultValue: "my-app" });
 * // Enter → { success: true, value: "my-app" }
 * @see {@link promptPassword} Hides what is typed.
 * @see {@link promptConfirm} Asks yes or no.
 */
export async function promptText(
    input: PromptTextArgumentsType,
): Promise<PromptResultType<string>> {
    const { defaultValue = "", validate } = input;

    return runPrompt({
        functionName: "promptText",
        options: input,
        view: createTextView({ defaultValue, isHidden: false }),
        hint: defaultValue ? `(${cleanText(defaultValue)})` : "",
        validate,
    });
}
