import { getDisplayWidth } from "@sgx4u/string";

/**
 * What Prettier counts one column wider than `getDisplayWidth`: a format
 * character outside an emoji, such as a zero-width space, a Hangul vowel or
 * final written on its own, and a hand or person that is not drawn as an emoji.
 */
const WIDER_IN_PRETTIER =
    /(?!\u200D\p{Extended_Pictographic}|[\u{E0020}-\u{E007F}])\p{Cf}|[\u1160-\u11FF\uD7B0-\uD7FF]|(?!\p{Emoji_Presentation})\p{Emoji_Modifier_Base}(?![\uFE0F\u200D\p{Emoji_Modifier}])/gu;

/**
 * Writes a Markdown table the way Prettier formats one: every column as wide as
 * its widest cell, left aligned.
 */
export function renderTable(rows: readonly (readonly string[])[]): string {
    const cells = rows.map((row) => row.map(toCell));
    const widths = (cells[0] ?? []).map((_, column) =>
        Math.max(3, ...cells.map((row) => measureCell(row[column] ?? ""))),
    );
    const [header = [], ...body] = cells;

    return [
        formatRow(header, widths),
        `| ${widths.map((width) => "-".repeat(width)).join(" | ")} |`,
        ...body.map((row) => formatRow(row, widths)),
    ].join("\n");
}

/**
 * A code span, a link address or a `<…>` link, which keep their `<`, or a `<`
 * that GitHub would read as the start of an HTML tag or comment.
 */
const TAG_START =
    /((`+).*?\2|\]\([^)]*\)|<(?:[a-z][a-z\d+.-]+:[^\s<>]*|[^\s<>@]+@[^\s<>]+)>)|(?<=(?<!\\)(?:\\\\)*)<(?=[a-z/!?])/giu;

/**
 * What a cell keeps as written (a code span, a link address or a web
 * address), or emphasis that Prettier writes with other marks: `*word*`
 * and `__word__`. A `*` or `__` inside a word is left as it is.
 */
const REWRITTEN =
    /(?<kept>(`+).*?\2|\]\([^)]*\)|https?:\/\/\S+)|(?<![\p{L}\p{N}\\*])(\*{1}|\*{3})(?![\s*]).*?(?<![\s\\*])\3(?![\p{L}\p{N}*])|(?<![\p{L}\p{N}\\_])(__)(?![\s_]).*?(?<![\s\\_])__(?![\p{L}\p{N}_])/gu;

/**
 * Makes text fit one cell. The marks Prettier would rewrite are escaped, and so
 * is the `<` of what reads as HTML, so the table is left as written and the text
 * reads as it was typed.
 */
function toCell(text: string): string {
    return (
        text
            .replaceAll(/\s+/gu, " ")
            .trim()
            // A pipe typed as `\\|` is escaped already.
            .replaceAll(/(?<=(?<!\\)(?:\\\\)*)\|/gu, "\\|")
            .replaceAll(REWRITTEN, (match, kept: string | undefined) =>
                kept === undefined
                    ? match.replaceAll(/^[*_]+|[*_]+$/gu, (marks) =>
                          marks.replaceAll(/./gu, "\\$&"),
                      )
                    : match,
            )
            .replaceAll(
                TAG_START,
                (_match, kept: string | undefined) => kept ?? "\\<",
            )
    );
}

/** One row, with its cells padded to the width of their column. */
function formatRow(row: readonly string[], widths: readonly number[]): string {
    const padded = row.map(
        (cell, column) =>
            cell + " ".repeat((widths[column] ?? 0) - measureCell(cell)),
    );

    return `| ${padded.join(" | ")} |`;
}

/** The columns Prettier counts for a cell. */
function measureCell(cell: string): number {
    return getDisplayWidth(cell) + (cell.match(WIDER_IN_PRETTIER)?.length ?? 0);
}
