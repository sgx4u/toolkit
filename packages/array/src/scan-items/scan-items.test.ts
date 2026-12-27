import { describe, expect, it } from "vitest";
import { scanItems } from "./scan-items.js";

describe("scanItems", () => {
    it("returns every accumulated value, one per item", () => {
        expect(
            scanItems({
                array: [1, 2, 3],
                initial: 0,
                reducer: (sum, item) => sum + item,
            }),
        ).toEqual([1, 3, 6]);
    });

    it("does not put the initial value in the result", () => {
        expect(
            scanItems({
                array: [1],
                initial: 10,
                reducer: (sum, item) => sum + item,
            }),
        ).toEqual([11]);
    });

    it("returns an empty array for empty input and does not call the reducer", () => {
        let calls = 0;
        expect(
            scanItems({
                array: [],
                initial: 0,
                reducer: (sum: number, item: number) => {
                    calls += 1;
                    return sum + item;
                },
            }),
        ).toEqual([]);
        expect(calls).toBe(0);
    });

    it("passes the accumulator, item, index and array to the reducer", () => {
        const array = ["a", "b"];
        const calls: unknown[][] = [];

        scanItems({
            array,
            initial: "",
            reducer: (accumulator, item, index, source) => {
                calls.push([accumulator, item, index, source]);
                return accumulator + item;
            },
        });

        expect(calls).toEqual([
            ["", "a", 0, array],
            ["a", "b", 1, array],
        ]);
    });

    it("matches getRunningTotals for a sum", () => {
        expect(
            scanItems({
                array: [5, -5, 2.5],
                initial: 0,
                reducer: (sum, item) => sum + item,
            }),
        ).toEqual([5, 0, 2.5]);
    });

    it("can accumulate a value that is not a number", () => {
        expect(
            scanItems({
                array: [1, 2, 3],
                initial: [] as number[],
                reducer: (kept, item) => [...kept, item],
            }),
        ).toEqual([[1], [1, 2], [1, 2, 3]]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2, 3];

        const scanned = scanItems({
            array,
            initial: 0,
            reducer: (sum, item) => sum + item,
        });

        expect(array).toEqual([1, 2, 3]);
        expect(scanned).not.toBe(array);
    });
});
