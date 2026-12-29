import { getDisplayWidth, pad } from "@sgx4u/string";
import type { TextTableAlignType } from "@sgx4u/string";
import {
    findLastCodeFences,
    readCodeSpan,
} from "../utils/inline-tokens.util.js";
import type { FormatMarkdownTableArgumentsType } from "./format-markdown-table.type.js";

/** The most characters a padded table may take. */
const maximumPaddedLength = 10_000_000;

/**
 * Writes rows as a GitHub-flavoured Markdown table.
 *
 * The input shape matches `formatTextTable` of `@sgx4u/string`:
 * `rows`, optional `header` and `align`. Columns are padded by display width so
 * the source lines up. A cell is Markdown and keeps its marks, so pass plain
 * text through {@link escapeMarkdown} first. `|` is written as `\|`, unless it
 * is escaped already. A line break in a cell becomes `<br>`. The alignment row
 * uses `:--`, `:-:` and `--:`. A missing header writes an empty header row,
 * because a GitHub table needs one. Rows shorter than the header get empty
 * cells. Empty rows and no header give `""`. A table that would be more than 10
 * million characters once padded, such as one very wide cell over thousands of
 * rows, is written without padding. Nothing throws and no input is mutated.
 *
 * @example
 * formatMarkdownTable({ header: ["n"], rows: [["1"]] })
 * // "| n   |\n| :-- |\n| 1   |"
 * formatMarkdownTable({ rows: [["a", "b"]] })
 * // "|     |     |\n| :-- | :-- |\n| a   | b   |"
 * formatMarkdownTable({ rows: [] }) // ""
 * @see {@link extractMarkdownTables} Reads the tables of a document.
 * @see {@link escapeMarkdown} Escapes plain text for a cell.
 */
export function formatMarkdownTable({
    rows,
    header,
    align = [],
}: FormatMarkdownTableArgumentsType): string {
    const columnCount = rows.reduce(
        (count, row) => Math.max(count, row.length),
        header?.length ?? 0,
    );
    if (columnCount === 0) return "";

    const headerRow = Array.from(header ?? [], escapeCell);
    const body = rows.map((row) => Array.from(row, escapeCell));
    let widths = columnWidths([headerRow, ...body], columnCount);
    const lineLength = widths.reduce((sum, width) => sum + width + 3, 0);
    // One wide cell over many rows would pad past the longest string.
    if (lineLength * (body.length + 2) > maximumPaddedLength) {
        widths = widths.map(() => 0);
    }

    const lines = [
        formatRow(headerRow, widths, align),
        formatAlign(widths, align),
        ...body.map((row) => formatRow(row, widths, align)),
    ];

    return lines.join("\n");
}

/** Escapes each bare `|` and turns line breaks into `<br>`. */
function escapeCell(cell: string): string {
    const lastCodeFences = findLastCodeFences(cell);
    let escaped = "";
    let index = 0;
    while (index < cell.length) {
        const character = cell.charAt(index);
        let end = index + 1;
        if (character === "`") {
            ({ end } = readCodeSpan(cell, index, lastCodeFences));
        }
        // A second backslash before `\|` ends the cell in some renderers.
        if (character === "\\") end += 1;
        const token = cell.slice(index, end);
        escaped += character === "\\" ? token : token.replaceAll("|", "\\|");
        index = end;
    }

    return escaped.replaceAll(/\r\n|\n|\r/gu, "<br>");
}

/** Display width of the widest cell of each column. */
function columnWidths(
    rows: readonly (readonly string[])[],
    columnCount: number,
): number[] {
    const widths = Array.from({ length: columnCount }, () => 3);
    for (const row of rows) {
        for (let column = 0; column < columnCount; column += 1) {
            const width = getDisplayWidth(row[column] ?? "");
            if (width > widths[column]!) widths[column] = width;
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

/** One Markdown row. */
function formatRow(
    row: readonly string[],
    widths: readonly number[],
    align: readonly TextTableAlignType[],
): string {
    const cells = widths.map((width, column) =>
        pad({
            text: row[column] ?? "",
            maximumLength: width,
            align: textPositions[align[column] ?? "left"],
            unit: "column",
        }),
    );

    return `| ${cells.join(" | ")} |`;
}

/** The alignment row. */
function formatAlign(
    widths: readonly number[],
    align: readonly TextTableAlignType[],
): string {
    const cells = widths.map((width, column) =>
        alignMarker(width, align[column] ?? "left"),
    );

    return `| ${cells.join(" | ")} |`;
}

/** `:--`, `:-:` or `--:` padded to `width`. */
function alignMarker(width: number, align: TextTableAlignType): string {
    if (align === "center") return `:${"-".repeat(Math.max(1, width - 2))}:`;
    if (align === "right") return `${"-".repeat(Math.max(2, width - 1))}:`;

    return `:${"-".repeat(Math.max(2, width - 1))}`;
}
