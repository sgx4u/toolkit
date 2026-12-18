import { describe, expect, it } from "vitest";
import { unzipWith } from "./unzip-with.js";

describe("unzipWith", () => {
    it("combines each column", () => {
        expect(
            unzipWith({
                rows: [
                    [1, 10],
                    [2, 20],
                ],
                combine: (column) => (column[0] ?? 0) + (column[1] ?? 0),
            }),
        ).toEqual([3, 30]);
    });

    it("passes the column as one array, plus its index", () => {
        const calls: [unknown[], number][] = [];
        unzipWith({
            rows: [
                [1, "a"],
                [2, "b"],
            ],
            combine: (column, index) => calls.push([column, index]),
        });

        expect(calls).toEqual([
            [[1, 2], 0],
            [["a", "b"], 1],
        ]);
    });

    it("leaves undefined where a short row has no cell", () => {
        expect(
            unzipWith({ rows: [[1, 2], [3]], combine: (column) => column }),
        ).toEqual([
            [1, 3],
            [2, undefined],
        ]);
    });

    it("returns [] without calling combine for no rows", () => {
        let calls = 0;

        expect(unzipWith({ rows: [], combine: () => (calls += 1) })).toEqual(
            [],
        );
        expect(calls).toBe(0);
    });

    it("handles many rows", () => {
        const rows = Array.from({ length: 200_000 }, () => [1]);

        expect(unzipWith({ rows, combine: (column) => column.length })).toEqual(
            [200_000],
        );
    });

    it("does not mutate the input", () => {
        const rows = [[1], [2]];
        unzipWith({ rows, combine: (column) => column });

        expect(rows).toEqual([[1], [2]]);
    });
});
