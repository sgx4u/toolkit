import { createCsvReader } from "../utils/csv.util.js";
import type { CsvDelimiterType } from "./detect-delimiter.type.js";

/** In order of preference when two fit the text equally well. */
const candidates: readonly CsvDelimiterType[] = [",", ";", "\t", "|"];

/** How many rows are looked at. */
const sampleRows = 20;

/** How many characters the reader gets at a time while sampling. */
const sampleStep = 4096;

/**
 * Guesses the delimiter of CSV text: comma, semicolon, tab or pipe.
 *
 * The first 20 rows that are not blank are read with each of the four, so a
 * delimiter inside a quoted field does not count. The one that gives the most
 * rows the same number of fields, two or more, wins. On a tie the one with
 * more fields wins, then the order comma, semicolon, tab, pipe. Text where
 * none of them splits a row, such as one column or empty text, gives `","`.
 * A guess can be wrong on a very short file, so let the user change it.
 * Nothing throws.
 *
 * @example
 * detectDelimiter("name;price\nPen;1,50\nInk;3,20") // ";"
 * detectDelimiter('name,note\nAda,"a;b;c"') // ","
 * @see {@link parseCsv} Reads the text with the delimiter.
 */
export function detectDelimiter(text: string): CsvDelimiterType {
    let best: CsvDelimiterType = ",";
    let bestShare = 0;
    let bestFields = 0;
    for (const delimiter of candidates) {
        const { share, fields } = scoreRows(sampleCsv(text, delimiter));
        if (share > bestShare || (share === bestShare && fields > bestFields)) {
            best = delimiter;
            bestShare = share;
            bestFields = fields;
        }
    }

    return best;
}

/** The first rows of the text that are not blank. */
function sampleCsv(text: string, delimiter: string): string[][] {
    const rows: string[][] = [];
    const reader = createCsvReader({
        delimiter,
        onRow: (row) => {
            if (row.length > 1 || row[0] !== "") rows.push(row);
        },
    });
    let index = 0;
    while (index < text.length && rows.length < sampleRows) {
        reader.write(text.slice(index, index + sampleStep));
        index += sampleStep;
    }

    if (rows.length < sampleRows) reader.end();

    return rows.slice(0, sampleRows);
}

/**
 * The most common number of fields above one, and the share of rows that
 * have it.
 */
function scoreRows(rows: readonly string[][]): {
    share: number;
    fields: number;
} {
    const counts = new Map<number, number>();
    for (const row of rows) {
        if (row.length > 1) {
            counts.set(row.length, (counts.get(row.length) ?? 0) + 1);
        }
    }

    let share = 0;
    let fields = 0;
    for (const [length, count] of counts) {
        const next = count / rows.length;
        if (next > share || (next === share && length > fields)) {
            share = next;
            fields = length;
        }
    }

    return { share, fields };
}
