import { getDisplayWidth } from "@sgx4u/string";
import type { TerminalOutputType } from "../types/terminal.type.js";

/** The rows to show and where the cursor rests. */
export type FrameType = {
    rows: readonly string[];
    /** Without a place for the cursor, it stays after the last row. */
    cursor?: { row: number; column: number };
};

/** The room a frame has. */
export type SizeType = {
    /** Columns of a row, one less than the window, so no row wraps. */
    width: number;
    /** Rows of a frame, one less than the window, or those left for a body. */
    maximumRows: number;
};

/** Draws one frame over the one before it. */
export type ScreenType = {
    getSize(): SizeType;
    /** Writes the frame as one string. A frame of no rows erases. */
    draw(frame: FrameType): void;
};

/** Keeps track of what is drawn on `output`, so that it can be replaced. */
export function createScreen(output: TerminalOutputType): ScreenType {
    let widths: number[] = [];
    let cursor = { row: 0, column: 0 };

    return {
        getSize() {
            return {
                width: Math.max(1, (output.columns || 80) - 1),
                maximumRows: Math.max(1, (output.rows || 24) - 1),
            };
        },
        draw(frame) {
            const columns = output.columns || 80;
            const up = countRowsAbove(widths, cursor, columns);
            widths = frame.rows.map((row) => getDisplayWidth(row));
            const last = Math.max(0, frame.rows.length - 1);
            cursor = frame.cursor ?? { row: last, column: widths[last] ?? 0 };

            let text = `${moveUp(up)}\r\u001B[J${frame.rows.join("\n")}`;
            if (frame.cursor !== undefined) {
                const column = Math.min(cursor.column, columns - 1);
                text += `${moveUp(last - cursor.row)}\r`;
                if (column > 0) text += `\u001B[${column}C`;
            }

            output.write(text);
        },
    };
}

/**
 * The window rows between the start of the drawn frame and the cursor. After
 * the window became narrower, the terminal has wrapped long rows.
 */
function countRowsAbove(
    widths: readonly number[],
    cursor: { row: number; column: number },
    columns: number,
): number {
    const { row, column } = cursor;
    // A cursor after the last character of a row that fills the window stays
    // on that row.
    let count =
        column < (widths[row] ?? 0)
            ? Math.floor(column / columns)
            : Math.max(0, Math.ceil(column / columns) - 1);
    for (const width of widths.slice(0, row)) {
        count += Math.max(1, Math.ceil(width / columns));
    }

    return count;
}

/** The code that moves the cursor up, or nothing for no rows. */
function moveUp(count: number): string {
    return count > 0 ? `\u001B[${count}A` : "";
}
