import { describe, expect, it } from "vitest";
import { wrapNumber } from "./wrap-number.js";

describe("wrapNumber", () => {
    it.each([
        [370, 0, 360, 10],
        [-1, 0, 5, 4],
        [360, 0, 360, 0],
        [181, -180, 180, -179],
        [3, 0, 5, 3],
        [370.1, 0, 360, 10.1],
        [-0.1, 0, 1, 0.9],
        [0.7, 0.1, 0.4, 0.1],
        [1e21, 0, 360, 280],
    ])("wraps %s into %s to %s", (value, lower, upper, result) => {
        expect(wrapNumber({ value, lower, upper })).toBe(result);
    });

    it("returns a number inside a range with an infinite bound", () => {
        expect(wrapNumber({ value: 5, lower: 0, upper: Infinity })).toBe(5);
    });

    it.each([
        [0.3 - 0.2 - 0.1, 0, 1],
        [-1e-14, 0, 360],
    ])("never returns upper for %s", (value, lower, upper) => {
        expect(wrapNumber({ value, lower, upper })).toBe(lower);
    });

    it("has no answer for an empty range or a value that is not finite", () => {
        expect(wrapNumber({ value: 1, lower: 2, upper: 2 })).toBeUndefined();
        expect(
            wrapNumber({ value: Infinity, lower: 0, upper: 1 }),
        ).toBeUndefined();
        expect(
            wrapNumber({ value: 1, lower: 0, upper: Number.NaN }),
        ).toBeUndefined();
    });

    it.each([
        [-1, 0, Infinity],
        [-1.5e308, -1e308, 1e308],
    ])(
        "has no answer for %d outside a range of no finite width",
        (value, lower, upper) => {
            expect(wrapNumber({ value, lower, upper })).toBeUndefined();
        },
    );
});
