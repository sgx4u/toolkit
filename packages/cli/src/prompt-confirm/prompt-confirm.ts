import type { PromptResultType } from "../types/prompt.type.js";
import { runPrompt } from "../utils/prompt-session.util.js";
import type { PromptViewType } from "../utils/prompt-session.util.js";
import { fitText } from "../utils/terminal.util.js";
import type { PromptConfirmArgumentsType } from "./prompt-confirm.type.js";

/**
 * Asks a question that is answered with yes or no.
 *
 * `y` and `n` choose, in either case, Backspace takes the choice back, and
 * Enter submits it. A key alone never submits, so a habitual Enter does not
 * answer the next question. The hint is `(y/n)`, or `(Y/n)` or `(y/N)` with a
 * default. Without a default, Enter alone shows `Press y or n`. Ctrl+C and
 * Ctrl+D give the reason `"cancelled"`, and the other endings are those of
 * `promptText`.
 *
 * @returns `success` with `true` for yes, or the `reason` and a `message`.
 * @throws `Error` when the input or the output is in use by another prompt, a
 * spinner or a progress bar.
 * @example
 * await promptConfirm({ question: "Delete it?" });
 * // "y" Enter → { success: true, value: true }
 * @see {@link promptSelect} Offers more than two answers.
 */
export async function promptConfirm(
    input: PromptConfirmArgumentsType,
): Promise<PromptResultType<boolean>> {
    const { defaultValue } = input;

    return runPrompt({
        functionName: "promptConfirm",
        options: input,
        view: createConfirmView(defaultValue),
        hint:
            defaultValue === undefined
                ? "(y/n)"
                : defaultValue
                  ? "(Y/n)"
                  : "(y/N)",
    });
}

/** The row with the choice, which `y`, `n` and Backspace change. */
function createConfirmView(
    defaultValue: boolean | undefined,
): PromptViewType<boolean> {
    let choice: boolean | undefined;

    return {
        handleKey(text, key) {
            if (key.name === "return" || key.name === "enter") {
                const value = choice ?? defaultValue;
                if (value === undefined) {
                    return { type: "error", error: "Press y or n" };
                }

                return {
                    type: "submit",
                    value,
                    answer: value ? "Yes" : "No",
                };
            }

            if (key.name === "backspace") choice = undefined;
            else if (text === "y" || text === "Y") choice = true;
            else if (text === "n" || text === "N") choice = false;
            else return undefined;

            return { type: "edit" };
        },
        render({ width }) {
            const word = choice === undefined ? "" : choice ? "Yes" : "No";
            const row = fitText(`> ${word}`, width);

            return { rows: [row], cursorRow: 0, cursorColumn: row.length };
        },
    };
}
