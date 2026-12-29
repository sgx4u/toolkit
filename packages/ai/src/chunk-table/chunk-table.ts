import { escapeCsv, parseCsv } from "@sgx4u/data-format";
import {
    findFittingStart,
    listCharacters,
    packAtoms,
    paragraphRank,
    sentenceRank,
} from "../utils/atoms.util.js";
import type { AtomType } from "../utils/atoms.util.js";
import { readChunkOptions } from "../utils/chunk-options.util.js";
import { findLastFit } from "../utils/last-fit.util.js";
import type { RangeType } from "../utils/range.util.js";
import type {
    ChunkTableArgumentsType,
    TableChunkType,
} from "./chunk-table.type.js";

/** A written row, or a part of one, and the data row it comes from. */
type RowAtomType = AtomType & {
    row: number;
};

/** How many characters of a long cell are first tried for one row. */
const searchedLength = 1024;

/**
 * Splits tabular data into chunks of at most `maxTokens` tokens, each with
 * the header.
 *
 * The table is `rows`, whose first row is the header unless `header` is
 * given, or `text` as delimited text. An empty table, or one with a header
 * and no data rows, gives `[]`. Each chunk is written as a Markdown table or
 * as CSV, chosen by `format`. A short row is filled with empty cells, so every
 * chunk has the same columns. `start` and `end` are indexes of data rows,
 * counting from 0, and `end` is exclusive. With `overlapTokens` above 0, a
 * chunk starts by repeating whole data rows from the end of the chunk before
 * it. The input is not changed.
 *
 * A data row that does not fit with the header is written as several rows with
 * the same columns. Each holds the part of the cells that fits, cut between
 * sentences or words where it can be, and the cells already written are empty.
 * The parts of a cell join back to that cell.
 *
 * @returns The chunks, in the order of the rows.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When `overlapTokens` is not a non-negative integer below `maxTokens`.
 * @throws {@link RangeError} When `delimiter` is empty, or holds a quote or a line break.
 * @throws {@link RangeError} When the header with one character of a row counts more than `maxTokens`.
 * @throws {@link RangeError} The engine's own error, when `locale` is not a language tag it accepts and a cell has to be cut into sentences, words or characters.
 * @example
 * chunkTable({
 *     rows: [
 *         ["name", "n"],
 *         ["a", "1"],
 *         ["b", "2"],
 *         ["c", "3"],
 *     ],
 *     maxTokens: 40,
 *     overlapTokens: 0,
 *     countTokens: (text) => text.length,
 * })
 * // [{ text: "| name | n |\n| --- | --- |\n| a | 1 |", start: 0, end: 1, tokenCount: 36 }, ...]
 * @see {@link chunkMarkdown} Splits a Markdown document, and repeats a table header when a table is split.
 * @see {@link chunkText} Splits plain text, which has no rows.
 */
export function chunkTable(input: ChunkTableArgumentsType): TableChunkType[] {
    const { delimiter = ",", format = "markdown" } = input;
    if (!/^[^"\r\n]+$/.test(delimiter)) {
        throw new RangeError(
            `chunkTable: delimiter must be one or more characters without a quote or a line break, received ${JSON.stringify(delimiter)}`,
        );
    }

    const { maxTokens, overlapTokens, countTokens, locale } = readChunkOptions(
        "chunkTable",
        input,
    );
    const { header, data } = readTable(input, delimiter);
    if (data.length === 0) return [];

    const width = data.reduce(
        (widest, row) => Math.max(widest, row.length),
        header.length,
    );
    const writeRow = (cells: readonly string[]): string => {
        const filled = Array.from(
            { length: width },
            (_, index) => cells[index] ?? "",
        );

        if (format === "markdown") {
            return `| ${filled.map(writeMarkdownCell).join(" | ")} |`;
        }

        const line = filled
            .map((cell) => escapeCsv({ text: cell, delimiter }))
            .join(delimiter);

        // An empty line would be read as no row.
        return line === "" ? '""' : line;
    };
    const head =
        format === "csv"
            ? writeRow(header)
            : `${writeRow(header)}\n|${" --- |".repeat(width)}`;
    const writeChunk = (body: string): string => `${head}\n${body}`;
    const rowFits = (cells: readonly string[]): boolean =>
        countTokens(writeChunk(writeRow(cells))) <= maxTokens;

    let body = "";
    const atoms: RowAtomType[] = [];
    for (const [row, cells] of data.entries()) {
        const parts = rowFits(cells)
            ? [cells]
            : splitRow({ cells, rowFits, locale, maxTokens });
        for (const [index, part] of parts.entries()) {
            const start = body.length;
            body += `${writeRow(part)}\n`;
            atoms.push({
                start,
                end: body.length,
                rank: index === 0 ? paragraphRank : sentenceRank - 1,
                row,
            });
        }
    }

    /** The written rows of a span, without the line break after the last one. */
    const readRows = ({ start, end }: RangeType): string =>
        body.slice(start, end - 1);
    const ranges = packAtoms({
        atoms,
        fits: (range) => countTokens(writeChunk(readRows(range))) <= maxTokens,
        ...(overlapTokens > 0 && {
            overlapFits: (range: RangeType) =>
                countTokens(readRows(range)) <= overlapTokens,
        }),
    });

    const rowByStart = new Map(atoms.map(({ start, row }) => [start, row]));
    const rowByEnd = new Map(atoms.map(({ end, row }) => [end, row]));

    return ranges.map((range) => {
        const text = writeChunk(readRows(range));

        return {
            text,
            start: rowByStart.get(range.start)!,
            end: rowByEnd.get(range.end)! + 1,
            tokenCount: countTokens(text),
        };
    });
}

/** Reads the header and the data rows from `rows` or from delimited `text`. */
function readTable(
    { rows, header, text }: ChunkTableArgumentsType,
    delimiter: string,
): {
    header: readonly string[];
    data: readonly (readonly string[])[];
} {
    const table = rows ?? parseCsv({ text, delimiter, skipBlankLines: true });
    if (header !== undefined) return { header, data: table };

    return { header: table[0] ?? [], data: table.slice(1) };
}

/** Escapes a Markdown cell so a pipe or a line break does not split the row. */
function writeMarkdownCell(cell: string): string {
    // The backslashes before a `|` are doubled, so they stay part of the cell.
    return cell
        .replaceAll(/(\\*)\|/g, "$1$1\\|")
        .replaceAll(/\r\n|\r|\n/g, " ");
}

/**
 * Splits a row that does not fit into rows that do. Each cell is written in the
 * same column as before, and a cell that does not fit goes on in the next row.
 *
 * @throws {@link RangeError} When not even one character fits in a row of its own.
 */
function splitRow({
    cells,
    rowFits,
    locale,
    maxTokens,
}: {
    cells: readonly string[];
    rowFits: (cells: readonly string[]) => boolean;
    locale: string;
    maxTokens: number;
}): string[][] {
    const parts: string[][] = [];
    let part: string[] = cells.map(() => "");
    let isEmpty = true;

    for (const [column, cell] of cells.entries()) {
        let rest = cell;
        while (rest !== "") {
            // Only a start of the rest that is surely too long is searched,
            // so a long cell is not read whole for every row it is cut into.
            let length = searchedLength;
            while (
                length < rest.length &&
                rowFits(
                    part.map((written, index) =>
                        index === column ? rest.slice(0, length) : written,
                    ),
                )
            ) {
                length *= 2;
            }

            // Twice that, so the cut is far from where the start ends.
            const text = rest.slice(0, length * 2);
            const place = (end: number): string[] =>
                part.map((written, index) =>
                    index === column ? text.slice(0, end) : written,
                );
            let end = rowFits(place(text.length))
                ? text.length
                : findFittingStart({
                      text,
                      locale,
                      // A word that does not fit here may fit whole in the next row.
                      wholeWords: !isEmpty,
                      fits: (index) => rowFits(place(index)),
                  });
            // A long run of whitespace has no word to cut at, so it is cut by
            // characters.
            if (end === 0 && isEmpty) {
                const characters = listCharacters(text, locale);
                const count = findLastFit(0, characters.length, (candidate) =>
                    rowFits(place(characters[candidate - 1]!.end)),
                );
                end = characters[count - 1]?.end ?? 0;
                if (end === 0) throw createSizeError();
            }
            if (end > 0) {
                part = place(end);
                isEmpty = false;
                rest = rest.slice(end);
            }
            if (rest !== "") {
                parts.push(part);
                part = cells.map(() => "");
                isEmpty = true;
            }
        }
    }

    if (parts.length === 0 && !rowFits(part)) throw createSizeError();
    if (parts.length === 0 || !isEmpty) parts.push(part);

    return parts;

    /** Makes the error for a header that leaves no room for a row. */
    function createSizeError(): RangeError {
        return new RangeError(
            `chunkTable: maxTokens must be at least the token count of the header with one character of a row, received ${maxTokens}`,
        );
    }
}
