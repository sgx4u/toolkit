import type {
    TerminalArgumentsType,
    TerminalOutputType,
} from "../types/terminal.type.js";
import { wrapBehindSymbol } from "./frame.util.js";
import { createScreen } from "./screen.util.js";
import { busyOutputs, cleanText, detectInteractive } from "./terminal.util.js";

const frameMilliseconds = 100;
const plainUpdateMilliseconds = 5000;

/** What a row that is redrawn while work runs shows. */
export type StatusContentType = {
    /** The row for a terminal of `width` columns, at the frame `tick`. */
    renderRow: (frame: { width: number; tick: number }) => string;
    /** The line for a log, and the last line when none is given. */
    getText: () => string;
};

/** A row that shows that work is running. After its end, calls do nothing. */
export type StatusRowType = {
    /** Shows that the content changed. */
    refresh(): void;
    /** Writes a line that stays, above the row. */
    log(line: string): void;
    /** Ends with a mark and a text. */
    finish(symbol: "√" | "×", lastText: string | undefined): void;
    /** Ends without a last line. */
    stop(): void;
};

/**
 * Shows a row that is redrawn in a terminal, and lines in a log.
 *
 * @throws `Error` when the output is in use by a prompt or another row.
 */
export function createStatusRow({
    functionName,
    output = process.stderr,
    isInteractive,
    ...content
}: Omit<TerminalArgumentsType, "input"> &
    StatusContentType & { functionName: string }): StatusRowType {
    if (busyOutputs.has(output)) {
        throw new Error(`${functionName}: the output is already in use`);
    }

    busyOutputs.add(output);

    return (isInteractive ?? detectInteractive([output]))
        ? createDrawnRow(output, content)
        : createPlainRow(output, content);
}

/** The row of a terminal, which is drawn again and again. */
function createDrawnRow(
    output: TerminalOutputType,
    { renderRow, getText }: StatusContentType,
): StatusRowType {
    const screen = createScreen(output);
    let tick = 0;
    let isEnded = false;
    let pendingDraw: NodeJS.Immediate | undefined;

    const draw = (): void => {
        clearImmediate(pendingDraw);
        pendingDraw = undefined;
        const { width } = screen.getSize();
        screen.draw({ rows: [renderRow({ width, tick })] });
    };
    const scheduleDraw = (): void => {
        pendingDraw ??= setImmediate(draw);
    };
    const writeNewline = (): void => {
        output.write("\n");
    };
    const timer = setInterval(() => {
        tick += 1;
        draw();
    }, frameMilliseconds);
    timer.unref();
    output.on("resize", scheduleDraw);
    process.on("exit", writeNewline);
    draw();

    const end = (): void => {
        isEnded = true;
        clearInterval(timer);
        clearImmediate(pendingDraw);
        output.removeListener("resize", scheduleDraw);
        process.removeListener("exit", writeNewline);
        busyOutputs.delete(output);
    };

    return {
        refresh() {
            if (!isEnded) scheduleDraw();
        },
        log(line) {
            if (isEnded) return;
            screen.draw({ rows: [] });
            output.write(`${cleanText(line)}\n`);
            draw();
        },
        finish(symbol, lastText) {
            if (isEnded) return;
            end();
            screen.draw({
                rows: wrapBehindSymbol({
                    output,
                    symbol,
                    color: symbol === "√" ? "green" : "red",
                    text:
                        lastText === undefined
                            ? getText()
                            : cleanText(lastText),
                    width: screen.getSize().width,
                }),
            });
            writeNewline();
        },
        stop() {
            if (isEnded) return;
            end();
            screen.draw({ rows: [] });
        },
    };
}

/** The row of a log, which only writes lines. */
function createPlainRow(
    output: TerminalOutputType,
    { getText }: StatusContentType,
): StatusRowType {
    let writtenText = getText();
    let writtenAt = performance.now();
    let isEnded = false;
    const writeLine = (line: string): void => {
        if (!isEnded) output.write(`${line}\n`);
    };
    const end = (): void => {
        isEnded = true;
        busyOutputs.delete(output);
    };
    writeLine(writtenText);

    return {
        refresh() {
            if (isEnded) return;
            const text = getText();
            const now = performance.now();
            if (
                text === writtenText ||
                now - writtenAt < plainUpdateMilliseconds
            ) {
                return;
            }

            writtenText = text;
            writtenAt = now;
            writeLine(text);
        },
        log: (line) => writeLine(cleanText(line)),
        finish(symbol, lastText) {
            if (isEnded) return;
            writeLine(
                `${symbol} ${lastText === undefined ? getText() : cleanText(lastText)}`,
            );
            end();
        },
        stop() {
            if (!isEnded) end();
        },
    };
}
