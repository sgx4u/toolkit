import type {
    PromptOptionType,
    PromptResultType,
} from "../types/prompt.type.js";
import {
    assertOptions,
    createListView,
    unknownDefaultError,
} from "../utils/list-view.util.js";
import { runPrompt } from "../utils/prompt-session.util.js";
import type { PromptMultiSelectArgumentsType } from "./prompt-multi-select.type.js";

/**
 * Asks for any number of choices of a list.
 *
 * The list moves and filters as in `promptSelect`. Space chooses the
 * highlighted option or takes the choice back, so a filter holds no spaces.
 * Choices stay while the filter hides them. Enter submits the chosen values
 * in the order of `options`, which may be none. The endings are those of
 * `promptSelect`.
 *
 * @returns `success` with the values of the chosen options, or the `reason`
 * and a `message`.
 * @throws `RangeError` when `options` is empty or a value of `defaultValues`
 * is not an option value, also where no question can be asked. `Error` when
 * the input or the output is in use by another prompt, a spinner or a progress
 * bar. An error that `validate` throws or rejects with is passed on.
 * @example
 * const options = [{ value: 1, label: "One" }, { value: 2, label: "Two" }];
 * await promptMultiSelect({ question: "Pick", options });
 * // Down Space Up Space Enter → { success: true, value: [1, 2] }
 * @see {@link promptSelect} Asks for exactly one choice.
 */
export async function promptMultiSelect<const Value>(
    input: PromptMultiSelectArgumentsType<Value>,
): Promise<PromptResultType<Value[]>> {
    const {
        options,
        defaultValues = [],
        validate,
        output = process.stderr,
    } = input;
    assertOptions("promptMultiSelect", options);
    const chosen = findDefaults(options, defaultValues);
    const valuesAt = (indexes: number[]): Value[] =>
        indexes.map((index) => options[index]!.value);

    const result = await runPrompt<number[]>({
        functionName: "promptMultiSelect",
        options: input,
        view: createListView({
            options,
            output,
            active: 0,
            chosen,
            isMultiple: true,
        }),
        validate: validate && ((indexes) => validate(valuesAt(indexes))),
    });
    if (!result.success) return result;

    return { success: true, value: valuesAt(result.value) };
}

/**
 * The indexes of the options that hold one of `defaultValues`.
 *
 * @throws `RangeError` for a value that no option holds.
 */
function findDefaults<Value>(
    options: readonly PromptOptionType<Value>[],
    defaultValues: readonly Value[],
): number[] {
    const known = new Set(options.map(({ value }) => value));
    for (const value of defaultValues) {
        if (known.has(value)) continue;
        throw unknownDefaultError("promptMultiSelect", "defaultValues", value);
    }

    const wanted = new Set(defaultValues);

    return options.flatMap(({ value }, index) =>
        wanted.has(value) ? [index] : [],
    );
}
