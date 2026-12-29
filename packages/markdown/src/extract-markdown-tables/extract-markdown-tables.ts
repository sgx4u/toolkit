import { readMarkdownBlocks } from "../utils/markdown-blocks.util.js";
import type { MarkdownSegmentType } from "../utils/markdown-blocks.util.js";
import type { MarkdownTableType } from "./extract-markdown-tables.type.js";

/**
 * Returns the tables of a Markdown document, in document order.
 *
 * Each table is `{ header, rows, align }`, the shape
 * {@link formatMarkdownTable} takes. Tables are read as GitHub reads them: a
 * header row, a row of dashes with as many cells, and body rows up to an empty
 * line or the start of another block. The outer `|` may be left out. A short
 * row is filled with empty cells and a long one is cut to the header. A column
 * with no colon is `"left"`. A cell keeps its inline Markdown and `<br>`, and
 * `\|` becomes `|`; {@link stripMarkdown} gives the plain text of a cell.
 * Tables in code, HTML blocks, comments and front matter are skipped,
 * and a table in a quote or a list is read. The short rows of all the tables
 * together are filled with at most 500,000 cells; a table stops before a row
 * that would need more. A document without a table gives `[]`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * extractMarkdownTables("| name | size |\n| --- | --: |\n| a | 1 |")
 * // [{ header: ["name", "size"], rows: [["a", "1"]], align: ["left", "right"] }]
 * extractMarkdownTables("a | b\n--|--\n1")
 * // [{ header: ["a", "b"], rows: [["1", ""]], align: ["left", "left"] }]
 * extractMarkdownTables("no table") // []
 * @see {@link formatMarkdownTable} Writes rows as a table.
 */
export function extractMarkdownTables(markdown: string): MarkdownTableType[] {
    return readMarkdownBlocks(markdown).blocks.flatMap((block) => {
        if (block.kind !== "table") return [];
        const header = block.header.map(readCell);
        const rows = block.rows.map((row) =>
            header.map((_, column) => readCell(row[column])),
        );

        return [{ header, rows, align: block.align }];
    });
}

/** The text of a cell, with `\\|` read as `|`. An absent cell is empty. */
function readCell(cell: MarkdownSegmentType | undefined): string {
    return cell?.text.replaceAll("\\|", "|") ?? "";
}
