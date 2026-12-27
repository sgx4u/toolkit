import { wrapText } from "@sgx4u/string";
import type { TerminalOutputType } from "../types/terminal.type.js";
import { fitText, paint } from "./terminal.util.js";
import type { FrameType, SizeType } from "./screen.util.js";

/** The rows below the question of a prompt. */
export type PromptBodyType = {
    rows: string[];
    /** The row of `rows` the cursor rests on. */
    cursorRow: number;
    cursorColumn: number;
};

/**
 * Puts the question, the body and the error into at most `maximumRows` rows.
 * When they do not fit, the first rows go, but never the row of the cursor.
 */
export function composePromptFrame({
    output,
    question,
    renderBody,
    error,
    size,
}: {
    output: TerminalOutputType;
    question: string;
    /** Draws the body, told the rows that the question and error leave. */
    renderBody: (size: SizeType) => PromptBodyType;
    error: string | undefined;
    size: SizeType;
}): FrameType {
    const header = wrapBehindSymbol({
        output,
        symbol: "?",
        color: "cyan",
        text: question,
        width: size.width,
    });
    const taken = header.length + (error === undefined ? 0 : 1);
    const body = renderBody({
        width: size.width,
        maximumRows: Math.max(1, size.maximumRows - taken),
    });
    const rows = [...header, ...body.rows];
    if (error !== undefined) {
        rows.push(paint(output, "red", fitText(error, size.width)));
    }

    const cursorRow = header.length + body.cursorRow;
    const start = Math.min(
        Math.max(0, rows.length - size.maximumRows),
        cursorRow,
    );

    return {
        rows: rows.slice(start, start + size.maximumRows),
        cursor: {
            row: cursorRow - start,
            column: Math.min(body.cursorColumn, size.width),
        },
    };
}

/**
 * `text` wrapped behind a symbol: the symbol starts the first row, and the
 * others are indented under the text.
 */
export function wrapBehindSymbol({
    output,
    symbol,
    color,
    text,
    width,
}: {
    output: TerminalOutputType;
    symbol: "?" | "√" | "×";
    color: "cyan" | "green" | "red";
    text: string;
    width: number;
}): string[] {
    const lines = wrapText({ text, maximumWidth: width - 2 }).split("\n");

    return lines.map((line, index) => {
        const row = fitText(`${index === 0 ? symbol : " "} ${line}`, width);

        return index === 0
            ? paint(output, color, row.slice(0, 1)) + row.slice(1)
            : row;
    });
}
