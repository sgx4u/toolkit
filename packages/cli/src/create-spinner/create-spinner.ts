import { createStatusRow } from "../utils/status-row.util.js";
import { cleanText, fitText, paint } from "../utils/terminal.util.js";
import type {
    CreateSpinnerArgumentsType,
    SpinnerType,
} from "./create-spinner.type.js";

const symbols = ["|", "/", "-", "\\"];

/**
 * Shows that work is running.
 *
 * In a terminal, one row with a turning `| / - \` and the text is redrawn
 * every 100 milliseconds. A text too long for the row is cut with `...`.
 * `succeed` and `fail` replace the row with `√` or `×` and the whole text,
 * wrapped to the window, and `stop` erases it. The cursor is never hidden.
 * The timer does not keep the program alive, and a program that exits while
 * the spinner runs writes a line break first, so that an error starts on its
 * own line. It draws while the program waits, not during a long synchronous
 * task.
 *
 * Without a terminal, or in CI, nothing is redrawn: the text is written as a
 * line at the start, then each `log` line and the last line. `update` writes
 * its text only when it differs from the last one written and 5 seconds have
 * passed since then, so give a stage that must appear to `log`.
 *
 * @throws `Error` when the output is in use by a prompt, a progress bar or
 * another spinner.
 * @example
 * const spinner = createSpinner({ text: "Building" });
 * spinner.succeed("Built");
 * // without a terminal, all output: "Building\n√ Built\n"
 * @see {@link createProgressBar} Shows how far work of a known size is.
 * @see {@link promptText} Asks a question.
 */
export function createSpinner({
    text: firstText,
    output = process.stderr,
    ...options
}: CreateSpinnerArgumentsType): SpinnerType {
    let text = cleanText(firstText);
    const row = createStatusRow({
        ...options,
        functionName: "createSpinner",
        output,
        getText: () => text,
        renderRow: ({ width, tick }) => {
            const line = fitText(
                `${symbols[tick % symbols.length]!} ${text}`,
                width,
            );

            return paint(output, "cyan", line.slice(0, 1)) + line.slice(1);
        },
    });

    return {
        update(nextText) {
            text = cleanText(nextText);
            row.refresh();
        },
        log: row.log,
        succeed: (lastText) => row.finish("√", lastText),
        fail: (lastText) => row.finish("×", lastText),
        stop: row.stop,
    };
}
