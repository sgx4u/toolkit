import { describe, expect, it } from "vitest";
import { createSpreadsheet } from "../create-spreadsheet/create-spreadsheet.js";
import { readSpreadsheet } from "../read-spreadsheet/read-spreadsheet.js";
import { createSheetNames } from "./create-sheet-names.js";

/** Writes one empty sheet per name and gives the names the file has. */
async function writeNames(names: readonly string[]): Promise<string[]> {
    const result = await readSpreadsheet({
        bytes: await createSpreadsheet({
            sheets: names.map((name) => ({ name, rows: [] })),
        }),
    });
    if (!result.isValid) throw new Error(result.reason);

    return result.sheets.map((sheet) => sheet.name);
}

describe("createSheetNames", () => {
    it("keeps names that a sheet can have, in any language", () => {
        const names = ["Sales", "Bob's", "बिक्री 2026", "売上", "Ünal & Co."];

        expect(createSheetNames(names)).toEqual(names);
        expect(createSheetNames([])).toEqual([]);
    });

    it("replaces what a sheet name cannot hold", () => {
        expect(
            createSheetNames(["Q1/Q2", "a\\b?c*d:e[f]", "North\nSouth\t1"]),
        ).toEqual(["Q1-Q2", "a-b-c-d-e-f-", "North South 1"]);
        expect(createSheetNames(["a\uD800b\uFFFF!"])).toEqual(["a b !"]);
    });

    it("trims spaces and quotes from both ends", () => {
        expect(createSheetNames(["  ' Draft ' ", "James'"])).toEqual([
            "Draft",
            "James",
        ]);
    });

    it("names a blank text Sheet", () => {
        expect(createSheetNames(["", "   ", "''", "\u00AD"])).toEqual([
            "Sheet",
            "Sheet (2)",
            "Sheet (3)",
            "Sheet (4)",
        ]);
    });

    it("numbers History, which Excel keeps for itself", () => {
        expect(createSheetNames(["History", "HISTORY"])).toEqual([
            "History (2)",
            "HISTORY (3)",
        ]);
    });

    it("numbers the names Excel takes as the same", () => {
        expect(createSheetNames(["Pune", "pune", "Straße", "STRASSE"])).toEqual(
            ["Pune", "pune (2)", "Straße", "STRASSE (2)"],
        );
    });

    it("leaves a later name its own text", () => {
        expect(createSheetNames(["a", "a", "A (2)", "a"])).toEqual([
            "a",
            "a (3)",
            "A (2)",
            "a (4)",
        ]);
    });

    it("cuts to 31 characters with room for the number", () => {
        const long = "Northern region quarterly sales report";

        expect(createSheetNames([long, long])).toEqual([
            "Northern region quarterly sales",
            "Northern region quarterly s (2)",
        ]);
    });

    it("trims again after cutting", () => {
        expect(createSheetNames([`${"a".repeat(30)}'b`])).toEqual([
            "a".repeat(30),
        ]);
        expect(createSheetNames([`${"a".repeat(30)} b`])).toEqual([
            "a".repeat(30),
        ]);
    });

    it("never cuts through a surrogate pair", () => {
        const name = `${"a".repeat(30)}😀`;
        const near = `${"a".repeat(26)}😀bbb`;

        expect(createSheetNames([name])).toEqual(["a".repeat(30)]);
        expect(createSheetNames([near, near])).toEqual([
            near,
            `${"a".repeat(26)} (2)`,
        ]);
    });

    it("gives names that createSpreadsheet takes", async () => {
        const long = "x".repeat(40);
        const names = [
            ...["", "History", "history", "a/b", "a-b", "'", "ß", "SS"],
            ...["\u00AD".repeat(40), `'${long}'`, long, "\u0000", "\uDC00"],
            ...Array.from({ length: 12 }, () => long),
        ];
        const result = createSheetNames(Object.freeze(names));

        expect(result).toHaveLength(names.length);
        expect(await writeNames(result)).toEqual(result);
    });

    it("numbers many equal and nearly equal names in time", () => {
        const equal = Array.from({ length: 100_000 }, () => "a");
        const near = Array.from(
            { length: 100_000 },
            (_, index) => `${"a".repeat(27)}${Math.floor(index / 2)}`,
        );
        const started = performance.now();

        expect(createSheetNames(equal).at(-1)).toBe("a (100000)");
        expect(new Set(createSheetNames(near)).size).toBe(near.length);
        expect(createSheetNames([" ".repeat(1_000_000) + "a"])).toEqual(["a"]);
        expect(createSheetNames([`a${" ".repeat(1_000_000)}b`])).toEqual(["a"]);
        expect(performance.now() - started).toBeLessThan(5000);
    });
});
