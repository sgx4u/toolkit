import { describe, expect, it } from "vitest";
import { unzip } from "./unzip.js";
import { zip } from "../zip/zip.js";

describe("unzip", () => {
    it("turns rows into columns", () => {
        expect(
            unzip([
                [1, "a"],
                [2, "b"],
            ]),
        ).toEqual([
            [1, 2],
            ["a", "b"],
        ]);
    });

    it("undoes zip for rows of equal length", () => {
        const arrays = [
            [1, 2, 3],
            ["a", "b", "c"],
        ];

        expect(unzip(zip(arrays))).toEqual(arrays);
    });

    it("leaves undefined where a short row has no cell", () => {
        expect(unzip([[1, 2], [3]])).toEqual([
            [1, 3],
            [2, undefined],
        ]);
    });

    it("returns no columns for no rows or empty rows", () => {
        expect(unzip([])).toEqual([]);
        expect(unzip([[], []])).toEqual([]);
    });

    it("does not mutate the input and returns new columns", () => {
        const rows = [[1], [2]];
        const columns = unzip(rows);

        expect(rows).toEqual([[1], [2]]);
        expect(columns[0]).not.toBe(rows[0]);
    });
});
