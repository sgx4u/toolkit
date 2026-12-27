import { describe, expect, it } from "vitest";
import { castCsvValues } from "./cast-csv-values.js";
import type { CsvColumnTypeType } from "./cast-csv-values.type.js";

/** The value of one cell in a column of `type`. */
function cast(text: string, type: CsvColumnTypeType = "auto") {
    return castCsvValues({ records: [{ a: text }], columns: { a: type } })[0]!
        .a;
}

describe("castCsvValues", () => {
    it.each([
        ["", null],
        ["null", null],
        ["NULL", null],
        ["Null", "Null"],
        ["TRUE", true],
        ["False", false],
        ["yes", "yes"],
        ["0", 0],
        ["1", 1],
        ["-12.50", -12.5],
        ["0.000123456789012345", 0.000123456789012345],
        ["007", "007"],
        ["+4479", "+4479"],
        ["1e5", "1e5"],
        [" 1", " 1"],
        ["1,5", "1,5"],
        ["12345678901234567", "12345678901234567"],
        ["2026-02-30", "2026-02-30"],
        ["2026-03-01T10:00:00", "2026-03-01T10:00:00"],
        ["2026-03-01T24:00:00Z", "2026-03-01T24:00:00Z"],
        ["2026-03-01T10:00:00+99:00", "2026-03-01T10:00:00+99:00"],
        ["NaN", "NaN"],
    ])("reads %j by itself", (text, value) => {
        expect(cast(text)).toEqual(value);
    });

    it.each([
        ["2026-03-01", "2026-03-01T00:00:00.000Z"],
        ["2024-02-29 10:30Z", "2024-02-29T10:30:00.000Z"],
        ["2026-03-01T10:00:00.5+05:30", "2026-03-01T04:30:00.500Z"],
        ["2026-03-01T10:00:00-0100", "2026-03-01T11:00:00.000Z"],
        ["0050-01-01", "0050-01-01T00:00:00.000Z"],
    ])("reads the date %j", (text, instant) => {
        expect(cast(text)).toEqual(new Date(instant));
    });

    it("reads more in a column with a type", () => {
        expect(cast(" 007 ", "number")).toBe(7);
        expect(cast("1e3", "number")).toBe(1000);
        expect(cast("1e999", "number")).toBe("1e999");
        expect(cast("abc", "number")).toBe("abc");
        expect(cast("", "number")).toBeNull();
        expect(cast("Yes", "boolean")).toBe(true);
        expect(cast("0", "boolean")).toBe(false);
        expect(cast("maybe", "boolean")).toBe("maybe");
        expect(cast("2026-03-01T10:00", "date")).toEqual(
            new Date("2026-03-01T10:00:00Z"),
        );
        expect(cast("soon", "date")).toBe("soon");
        expect(cast("5", "text")).toBe("5");
    });

    it("drops the zeros of a fraction unless the column is text", () => {
        const records = [{ price: "5.00", version: "1.10" }];

        expect(castCsvValues(records)).toEqual([{ price: 5, version: 1.1 }]);
        expect(
            castCsvValues({ records, columns: { version: "text" } }),
        ).toEqual([{ price: 5, version: "1.10" }]);
    });

    it("keeps __proto__ a key and leaves the input alone", () => {
        const records = [Object.freeze({ ["__proto__"]: "1", toString: "2" })];
        const result = castCsvValues(records)[0]!;

        expect(Object.entries(result)).toEqual([
            ["__proto__", 1],
            ["toString", 2],
        ]);
        expect(records[0]!["__proto__"]).toBe("1");
    });
});
