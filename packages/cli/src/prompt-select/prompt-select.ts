import type { PromptResultType } from "../types/prompt.type.js";
import {
    assertOptions,
    createListView,
    unknownDefaultError,
} from "../utils/list-view.util.js";
import { runPrompt } from "../utils/prompt-session.util.js";
import type { PromptSelectArgumentsType } from "./prompt-select.type.js";

/**
 * Asks for one choice of a list.
 *
 * Up and Down move and wrap around, and Home, End, Page Up and Page Down jump.
 * Typing keeps the options whose label holds the typed text, without regard
 * to case or to how an accented letter is encoded, and highlights the first
 * of them. Backspace edits that filter.
 * When nothing matches, `No matches` shows and Enter does nothing. At most 10
 * options show, fewer in a short window, with a count such as `3/120` when
 * some are hidden. Ctrl+C and Ctrl+D give the reason `"cancelled"`, and the
 * other endings are those of `promptText`.
 *
 * @returns `success` with the value of the chosen option, or the `reason` and
 * a `message`.
 * @throws `RangeError` when `options` is empty or `defaultValue` is not an
 * option value, also where no question can be asked. `Error` when the input
 * or the output is in use by another prompt, a spinner or a progress bar.
 * @example
 * const options = [{ value: 1, label: "One" }, { value: 2, label: "Two" }];
 * await promptSelect({ question: "Pick", options });
 * // Down Enter → { success: true, value: 2 }
 * @see {@link promptMultiSelect} Asks for any number of choices.
 */
export async function promptSelect<const Value>(
    input: PromptSelectArgumentsType<Value>,
): Promise<PromptResultType<Value>> {
    const { options, defaultValue, output = process.stderr } = input;
    assertOptions("promptSelect", options);
    const active =
        defaultValue === undefined
            ? 0
            : options.findIndex(({ value }) => Object.is(value, defaultValue));
    if (active < 0) {
        throw unknownDefaultError("promptSelect", "defaultValue", defaultValue);
    }

    const result = await runPrompt<number[]>({
        functionName: "promptSelect",
        options: input,
        view: createListView({ options, output, active, isMultiple: false }),
    });
    if (!result.success) return result;

    return { success: true, value: options[result.value[0]!]!.value };
}
