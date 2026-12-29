import { getDisplayWidth } from "@sgx4u/string";
import { createStatusRow } from "../utils/status-row.util.js";
import { cleanText, fitText, paint } from "../utils/terminal.util.js";
import type {
    CreateProgressBarArgumentsType,
    ProgressBarType,
} from "./create-progress-bar.type.js";

const widestBar = 30;
const narrowestBar = 5;

/**
 * Shows how far work of a known size is.
 *
 * In a terminal, one row with the text, a bar, the percentage, the amounts and
 * the time left is redrawn every 100 milliseconds. The time left is worked out
 * from the average speed so far. In a narrow window the bar gets shorter and
 * then goes, and what still does not fit is cut with `...`. `succeed` and
 * `fail` replace the row with `√` or `×` and the text, and `stop` erases it.
 * The cursor is never hidden, and the timer does not keep the program alive.
 *
 * Without a terminal, or in CI, nothing is redrawn: a line is written at the
 * start, then at most one every 5 seconds while the amount changes, each `log`
 * line and the last line.
 *
 * @throws `Error` when the output is in use by a prompt, a spinner or another
 * bar.
 * @throws `RangeError` when `total` is not a finite number of 0 or more.
 * @example
 * const bar = createProgressBar({ text: "Copying", total: 2 });
 * bar.increment(2);
 * bar.succeed();
 * // without a terminal, all output: "Copying 0% 0/2\n√ Copying 100% 2/2\n"
 * @see {@link createSpinner} For work of an unknown size.
 */
export function createProgressBar({
    text: firstText,
    total: firstTotal,
    formatValue = String,
    output = process.stderr,
    ...options
}: CreateProgressBarArgumentsType): ProgressBarType {
    let text = cleanText(firstText);
    let total = readTotal(firstTotal);
    let value = 0;
    const startedAt = performance.now();

    /** The part that is done, from 0 to 1. Work of no size is done. */
    const getRatio = (): number =>
        total === 0 ? 1 : Math.min(1, Math.max(0, value / total));
    /** The percentage, which is 100 only when all is done, and the amounts. */
    const getNumbers = (): string =>
        cleanText(
            `${Math.floor(getRatio() * 100)}% ${formatValue(value)}/${formatValue(total)}`,
        );
    const row = createStatusRow({
        ...options,
        functionName: "createProgressBar",
        output,
        getText: () => `${text} ${getNumbers()}`,
        renderRow: ({ width }) => {
            const ratio = getRatio();
            const elapsed = performance.now() - startedAt;
            const end = `${getNumbers()}${formatTimeLeft(ratio, elapsed)}`;
            const room =
                width - getDisplayWidth(text) - getDisplayWidth(end) - 2;
            const barWidth = Math.min(widestBar, room);
            if (barWidth < narrowestBar)
                return fitText(`${text} ${end}`, width);

            const done = Math.floor(ratio * barWidth);

            return `${text} ${paint(output, "cyan", "█".repeat(done))}${"░".repeat(barWidth - done)} ${end}`;
        },
    });

    /** Takes a new amount. What is not a number changes nothing. */
    const setValue = (next: number): void => {
        if (Number.isFinite(next)) value = next;
    };

    return {
        update(change) {
            if (change.text !== undefined) text = cleanText(change.text);
            if (change.total !== undefined) total = readTotal(change.total);
            if (change.value !== undefined) setValue(change.value);
            row.refresh();
        },
        increment(amount = 1) {
            setValue(value + amount);
            row.refresh();
        },
        log: row.log,
        succeed: (lastText) => row.finish("√", lastText),
        fail: (lastText) => row.finish("×", lastText),
        stop: row.stop,
    };
}

/** Checks the amount of all the work. */
function readTotal(total: number): number {
    if (Number.isFinite(total) && total >= 0) return total;

    throw new RangeError(
        `createProgressBar: total must be a finite number of 0 or more, received ${total}`,
    );
}

/** The time left as ` 1:05 left`, or nothing while it is not known. */
function formatTimeLeft(ratio: number, elapsed: number): string {
    if (ratio === 0 || ratio === 1) return "";
    const seconds = Math.ceil((elapsed * (1 - ratio)) / ratio / 1000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    const lastTwo = [minutes, seconds % 60].map((part) =>
        String(part).padStart(2, "0"),
    );
    const clock =
        hours > 0
            ? `${hours}:${lastTwo.join(":")}`
            : `${minutes}:${lastTwo[1]!}`;

    return ` ${clock} left`;
}
