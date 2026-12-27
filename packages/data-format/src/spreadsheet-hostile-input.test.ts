import { createZip } from "./create-zip/create-zip.js";
import { readZip } from "./read-zip/read-zip.js";
import { describe, expect, it } from "vitest";
import {
    convertRowsToRecords,
    createSpreadsheet,
    readSpreadsheet,
} from "./index.js";

/**
 * The most one call on hostile input may take. A call whose time grows with
 * the square of the length takes far longer, also on a slow machine that
 * measures coverage.
 */
const timeLimitMs = 5000;
const hostileLength = 100_000;

/** A written file with the XML of one part replaced. */
async function replacePart(path: string, content: string): Promise<Uint8Array> {
    const read = await readZip({
        bytes: await createSpreadsheet({ sheets: [{ name: "A", rows: [] }] }),
        maximumSize: 1_000_000,
        maximumFiles: 100,
    });
    if (!read.isValid) throw new Error(read.reason);

    return createZip({
        files: read.files.map((file) =>
            file.path === path ? { path, content } : file,
        ),
    });
}

const pieces = [
    "<row>",
    "<row/>",
    "<row ",
    "</row>",
    '<c r="A1"/>',
    "<!--",
    "<![CDATA[",
    "<row><!--",
    "<!--<row >-->",
    "<![CDATA[<row ]]>",
    '<sheetData a="" ',
    "<",
    ">",
    '"',
    "&",
    " ",
    "a:",
];

describe("hostile input", () => {
    it.each(pieces)("reads or refuses a sheet of %j in time", async (piece) => {
        const filled = piece.repeat(
            Math.ceil((hostileLength * 5) / piece.length),
        );
        for (const content of [
            `<worksheet><sheetData>${filled}</sheetData></worksheet>`,
            `<worksheet><sheetData ${filled}`,
            filled,
        ]) {
            const bytes = await replacePart(
                "xl/worksheets/sheet1.xml",
                content,
            );
            const started = performance.now();

            await readSpreadsheet({ bytes });

            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        }
    });

    it("cuts a long sheet of comments that look like rows in time", async () => {
        const bytes = await replacePart(
            "xl/worksheets/sheet1.xml",
            `<worksheet><sheetData>${"<!--<row >-->".repeat(400_000)}</sheetData></worksheet>`,
        );
        const started = performance.now();

        await readSpreadsheet({ bytes });

        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });

    it("refuses a row too long to parse in one piece", async () => {
        const bytes = await replacePart(
            "xl/worksheets/sheet1.xml",
            `<worksheet><sheetData><row>${"<c/>".repeat(5_000_001)}</row></sheetData></worksheet>`,
        );

        expect(await readSpreadsheet({ bytes })).toEqual({
            isValid: false,
            reason: "tooLarge",
        });
    });

    it.each([
        ["xl/worksheets/sheet1.xml", "worksheet", "sheetData"],
        ["xl/sharedStrings.xml", "sst", "sst"],
    ])("refuses a very long prefix in %s", async (path, root, container) => {
        const prefix = "a".repeat(hostileLength);
        const inner =
            root === container
                ? ""
                : `<${prefix}:${container}></${prefix}:${container}>`;
        const name = root === container ? `${prefix}:${root}` : root;
        const bytes = await replacePart(
            path,
            `<${name} xmlns:${prefix}="u">${inner}</${name}>`,
        );

        expect(await readSpreadsheet({ bytes })).toEqual({
            isValid: false,
            reason: "damaged",
        });
    });

    it("refuses records with too many keys before building their rows", async () => {
        const records = Array.from({ length: 30_000 }, (_, index) => ({
            [`k${index}`]: 1,
        }));
        const started = performance.now();

        await expect(
            createSpreadsheet({ sheets: [{ name: "A", records }] }),
        ).rejects.toThrow(
            "createSpreadsheet: columns of A must be at most 16384, received 30000",
        );
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });

    it("refuses a few bytes that name far cells", async () => {
        const rows = Array.from(
            { length: 1000 },
            (_, index) =>
                `<row r="${1_048_576 - 999 + index}"><c r="XFD${1_048_576 - 999 + index}"><v>1</v></c></row>`,
        ).join("");
        const bytes = await replacePart(
            "xl/worksheets/sheet1.xml",
            `<worksheet><sheetData>${rows}</sheetData></worksheet>`,
        );
        const started = performance.now();

        expect(await readSpreadsheet({ bytes })).toEqual({
            isValid: false,
            reason: "tooLarge",
        });
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });

    it("writes and reads 100,000 rows of 10 columns", async () => {
        const rows = Array.from({ length: 100_000 }, (_, row) =>
            Array.from({ length: 10 }, (_, column) =>
                column % 2 === 0 ? row * column : `item ${row}-${column}`,
            ),
        );
        const started = performance.now();

        const bytes = await createSpreadsheet({
            sheets: [{ name: "A", rows }],
        });
        const result = await readSpreadsheet({ bytes });

        expect(performance.now() - started).toBeLessThan(60_000);
        const read = result.isValid ? (result.sheets[0]?.rows ?? []) : [];
        expect(read).toHaveLength(100_000);
        expect(read.at(-1)).toEqual(rows.at(-1));
        expect(convertRowsToRecords({ rows: read })).toHaveLength(99_999);
    }, 120_000);
});
