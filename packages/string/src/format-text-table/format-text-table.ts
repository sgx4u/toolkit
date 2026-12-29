import { padToLength } from "../utils/padding.util.js";
import { measureDisplayWidth } from "../utils/display-width.util.js";
import { splitLineTexts } from "../utils/lines.util.js";
import type {
    FormatTextTableArgumentsType,
    TextTableAlignType,
} from "./format-text-table.type.js";

/**
 * Lines up rows as a text table for a terminal.
 *
 * The call takes the bare rows or one arguments object.
 *
 * Columns are padded by display width, so a wide CJK character or an emoji
 * keeps the columns straight. A tab has no width there, so replace tabs in a
 * cell with spaces first. Two spaces sit between columns. A header is
 * followed by a line of `-` as wide as each column. A line break in a cell
 * becomes another line of that row. Rows of different lengths are padded
 * with empty cells. Lines are joined with `\n`, and no line has trailing
 * spaces. Empty rows and no header give `""`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * formatTextTable([["a", "b"], ["c", "d"]])
 * // "a  b\nc  d"
 * formatTextTable({ header: ["n"], rows: [["1"]] })
 * // "n\n-\n1"
 * formatTextTable({ rows: [] }) // ""
 * @see {@link getDisplayWidth} Counts the columns a cell occupies.
 */
export function formatTextTable(
    input: readonly (readonly string[])[] | FormatTextTableArgumentsType,
): string {
    const {
        rows,
        header,
        align = [],
    } = Array.isArray(input)
        ? { rows: input as readonly (readonly string[])[] }
        : (input as FormatTextTableArgumentsType);
    const columnCount = countColumns(rows, header);
    if (columnCount === 0) return "";

    const headerRows = header === undefined ? [] : [header];
    const widths = columnWidths([...headerRows, ...rows], columnCount);

    return [
        ...headerRows.map((row) => formatTableRow(row, widths, align)),
        ...headerRows.map(() => formatSeparator(widths)),
        ...rows.map((row) => formatTableRow(row, widths, align)),
    ].join("\n");
}

/** How many columns the header and the rows need. */
function countColumns(
    rows: readonly (readonly string[])[],
    header: readonly string[] | undefined,
): number {
    let count = header?.length ?? 0;
    for (const row of rows) {
        if (row.length > count) count = row.length;
    }

    return count;
}

/** Display width of the widest line of each column. */
function columnWidths(
    rows: readonly (readonly string[])[],
    columnCount: number,
): number[] {
    const widths = Array.from({ length: columnCount }, () => 0);
    for (const row of rows) {
        for (let column = 0; column < columnCount; column += 1) {
            for (const line of splitLineTexts(row[column] ?? "")) {
                const width = measureDisplayWidth(line);
                if (width > widths[column]!) widths[column] = width;
            }
        }
    }

    return widths;
}

/** Where the text sits in a cell of each alignment. */
const textPositions = {
    left: "end",
    right: "start",
    center: "center",
} as const;

/** One table row on as many lines as it needs, without trailing spaces. */
function formatTableRow(
    row: readonly string[],
    widths: readonly number[],
    align: readonly TextTableAlignType[],
): string {
    const cellLines = Array.from(row, (cell) => splitLineTexts(cell));
    let height = 1;
    for (const lines of cellLines) {
        if (lines.length > height) height = lines.length;
    }

    const lines: string[] = [];
    for (let lineIndex = 0; lineIndex < height; lineIndex += 1) {
        const pieces: string[] = [];
        for (let column = 0; column < widths.length; column += 1) {
            const text = cellLines[column]?.[lineIndex] ?? "";
            pieces.push(
                padToLength(
                    text,
                    widths[column]!,
                    " ",
                    textPositions[align[column] ?? "left"],
                    "column",
                ),
            );
        }

        lines.push(pieces.join("  ").trimEnd());
    }

    return lines.join("\n");
}

/** A line of `-` as wide as each column, with two spaces between. */
function formatSeparator(widths: readonly number[]): string {
    return widths
        .map((width) => "-".repeat(width))
        .join("  ")
        .trimEnd();
}
