import { describe, expect, it } from "vitest";
import * as spreadsheetPackage from "./topics/spreadsheet.topic.js";
import {
    convertRowsToRecords,
    createSheetNames,
    createSpreadsheet,
    formatCellReference,
    parseCellReference,
    readSpreadsheet,
} from "./index.js";

/**
 * The input sweep: every export is called with awkward values its types allow,
 * on frozen input. A call may only return, or refuse with a `RangeError` that
 * names the function.
 *
 * A new export needs a sweep of its own; the first test fails until the list
 * has it.
 */

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "constructor",
    "=1",
    "_x0000_",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
    "]]>",
    "<!--",
];

const awkwardValues = [
    ...awkwardTexts,
    null,
    Number.NaN,
    -0,
    Number.POSITIVE_INFINITY,
    1e308,
    true,
    new Date("x"),
    new Date(8.64e15),
    new Date(0),
];

async function expectOnlyRangeError(
    name: string,
    call: () => unknown,
): Promise<void> {
    try {
        await call();
    } catch (error) {
        expect(error).toBeInstanceOf(RangeError);
        expect((error as Error).message).toMatch(`${name}: `);
    }
}

describe("input sweep", () => {
    it("sweeps every export", () => {
        expect(Object.keys(spreadsheetPackage).sort()).toEqual([
            "convertRowsToRecords",
            "createSheetNames",
            "createSpreadsheet",
            "formatCellReference",
            "parseCellReference",
            "readSpreadsheet",
        ]);
    });

    it("convertRowsToRecords returns for any cell", () => {
        for (const value of awkwardValues) {
            const rows = Object.freeze([
                Object.freeze([value, "a"]),
                Object.freeze([value, value]),
            ]);

            for (const keepBlankRows of [false, true]) {
                expect(() =>
                    convertRowsToRecords({ rows, keepBlankRows }),
                ).not.toThrow();
            }
        }
    });

    it("createSheetNames gives names that are taken for any text", async () => {
        const names = Object.freeze([...awkwardTexts, ...awkwardTexts]);
        const sheets = createSheetNames(names).map((name) => ({
            name,
            rows: [],
        }));

        await expect(createSpreadsheet({ sheets })).resolves.toBeDefined();
    });

    it("formatCellReference writes or refuses any number", async () => {
        for (const value of [Number.NaN, -0, 0.5, -1, Infinity, 1e308]) {
            await expectOnlyRangeError("formatCellReference", () =>
                formatCellReference({ row: value, column: value }),
            );
        }
    });

    it("parseCellReference gives undefined for any other text", () => {
        for (const text of awkwardTexts) {
            expect(parseCellReference(text)).toBeUndefined();
        }
    });

    it("createSpreadsheet writes or refuses any value", async () => {
        for (const value of awkwardValues) {
            const rows = Object.freeze([Object.freeze([value, undefined])]);
            await expectOnlyRangeError("createSpreadsheet", () =>
                createSpreadsheet({ sheets: [{ name: "A", rows }] }),
            );
        }
        for (const text of awkwardTexts) {
            const records = [Object.freeze({ [text]: text })];
            const sheets = [
                [{ name: text, rows: [] }],
                [{ name: "A", records }],
                [{ name: "A", rows: [], columns: [{ header: text }] }],
                [{ name: "A", rows: [[1]], columns: [{ numberFormat: text }] }],
                [{ name: "A", rows: [], headerStyle: { textColor: text } }],
            ];
            for (const list of sheets) {
                await expectOnlyRangeError("createSpreadsheet", () =>
                    createSpreadsheet({ sheets: list }),
                );
            }
        }
    });

    it("readSpreadsheet returns for any bytes", async () => {
        const file = await createSpreadsheet({
            sheets: [{ name: "A", rows: [["a", 1, new Date(0)]] }],
        });
        for (const text of awkwardTexts) {
            const bytes = new TextEncoder().encode(text);

            await expect(readSpreadsheet({ bytes })).resolves.toMatchObject({
                isValid: false,
            });
        }
        // The file with one byte changed, at every tenth position.
        for (let at = 0; at < file.length; at += 10) {
            const bytes = file.slice();
            bytes[at] = (bytes[at] ?? 0) ^ 0xff;

            await expect(readSpreadsheet({ bytes })).resolves.toBeDefined();
        }
    });
});
