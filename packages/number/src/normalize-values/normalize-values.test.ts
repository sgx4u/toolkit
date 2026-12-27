import { describe, expect, it } from "vitest";
import { normalizeValues } from "./normalize-values.js";

describe("normalizeValues", () => {
    it("maps a bare array onto 0 through 1 by default", () => {
        expect(normalizeValues([1, 2, 3])).toEqual([0, 0.5, 1]);
        expect(normalizeValues([1, 2, 3, 4])).toEqual([0, 1 / 3, 2 / 3, 1]);
        expect(normalizeValues([10, 0, 5])).toEqual([1, 0, 0.5]);
    });

    it("accepts an arguments object", () => {
        expect(normalizeValues({ array: [1, 2, 3] })).toEqual([0, 0.5, 1]);
        expect(
            normalizeValues({ array: [1, 2, 3], method: "min-max" }),
        ).toEqual([0, 0.5, 1]);
    });

    it("gives all 0 when every value is equal", () => {
        expect(normalizeValues([5, 5, 5])).toEqual([0, 0, 0]);
        expect(normalizeValues([7])).toEqual([0]);
        expect(normalizeValues({ array: [5, 5], method: "z-score" })).toEqual([
            0, 0,
        ]);
        expect(normalizeValues({ array: [7], method: "z-score" })).toEqual([0]);
    });

    it("returns population z-scores", () => {
        const scaled = normalizeValues({
            array: [1, 2, 3, 4],
            method: "z-score",
        });

        expect(scaled[0]).toBeCloseTo(-1.3416407864998738, 12);
        expect(scaled[1]).toBeCloseTo(-0.4472135954999579, 12);
        expect(scaled[2]).toBeCloseTo(0.4472135954999579, 12);
        expect(scaled[3]).toBeCloseTo(1.3416407864998738, 12);
        expect(
            normalizeValues({
                array: [2, 4, 4, 4, 5, 5, 7, 9],
                method: "z-score",
            }),
        ).toEqual([-1.5, -0.5, -0.5, -0.5, 0, 0, 1, 2]);
    });

    it("returns an empty array for empty input", () => {
        expect(normalizeValues([])).toEqual([]);
        expect(normalizeValues({ array: [], method: "z-score" })).toEqual([]);
        expect(normalizeValues({ array: [], by: "n" })).toEqual([]);
    });

    it("reads each number through a property key", () => {
        expect(
            normalizeValues({
                array: [{ n: 1 }, { n: 2 }, { n: 3 }],
                by: "n",
            }),
        ).toEqual([0, 0.5, 1]);
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            normalizeValues({
                array: ["a", "bb", "ccc"],
                by: (item) => item.length,
            }),
        ).toEqual([0, 0.5, 1]);
    });

    it("keeps the input order", () => {
        expect(normalizeValues([3, 1, 2])).toEqual([1, 0, 0.5]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [3, 1, 2];

        const scaled = normalizeValues(array);

        expect(array).toEqual([3, 1, 2]);
        expect(scaled).not.toBe(array);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            normalizeValues(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            normalizeValues({ array: [{ n: 1 }] });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
