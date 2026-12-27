import { describe, expect, it } from "vitest";
import {
    formatCsvLine,
    listCsvValues,
    protectByteOrderMark,
} from "./csv-format.util.js";

const options = { delimiter: ",", lineEnding: "\n", guardFormulas: true };

describe("csv format utilities", () => {
    it("writes a row, guards a formula and keeps a number", () => {
        expect(formatCsvLine(["=1", -5, true, null, "a,b"], options)).toBe(
            '\'=1,-5,true,,"a,b"\n',
        );
    });

    it("lists own values in header order", () => {
        expect(listCsvValues({ b: 2 }, ["a", "b", "toString"])).toEqual([
            undefined,
            2,
            undefined,
        ]);
    });

    it("quotes a leading byte order mark only", () => {
        expect(protectByteOrderMark("\uFEFFa,b\n", options)).toBe(
            '"\uFEFFa",b\n',
        );
        expect(protectByteOrderMark("a\n", options)).toBe("a\n");
    });
});
