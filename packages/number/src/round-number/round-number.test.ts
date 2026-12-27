import { describe, expect, it } from "vitest";
import { roundNumber } from "./round-number.js";

describe("roundNumber", () => {
    it("rounds to a whole number, halves away from zero", () => {
        expect(roundNumber(2.5)).toBe(3);
        expect(roundNumber(-2.5)).toBe(-3);
        expect(roundNumber(2.4)).toBe(2);
    });

    it.each([
        [1.005, 2, 1.01],
        [2.675, 2, 2.68],
        [-1.005, 2, -1.01],
        [1234, -2, 1200],
        [1.5, 5, 1.5],
        [5, -3, 0],
    ])("rounds %s to %s places", (value, precision, rounded) => {
        expect(roundNumber({ value, precision })).toBe(rounded);
    });

    it.each([
        ["halfExpand", [3, -3, 2, -2]],
        ["halfEven", [2, -2, 2, -2]],
        ["ceil", [3, -2, 3, -2]],
        ["floor", [2, -3, 2, -3]],
        ["trunc", [2, -2, 2, -2]],
    ] as const)("rounds with %s", (mode, expected) => {
        const rounded = [2.5, -2.5, 2.1, -2.1].map((value) =>
            roundNumber({ value, mode }),
        );

        expect(rounded).toEqual(expected);
    });

    it("rounds a half to the even step on either side", () => {
        expect(roundNumber({ value: 3.5, mode: "halfEven" })).toBe(4);
        expect(roundNumber({ value: 2.51, mode: "halfEven" })).toBe(3);
        expect(roundNumber({ value: -1.29, precision: 1, mode: "trunc" })).toBe(
            -1.2,
        );
    });

    it("takes a precision from -400 to 400", () => {
        expect(roundNumber({ value: 1.5, precision: 400 })).toBe(1.5);
        expect(roundNumber({ value: 1.5, precision: -400 })).toBe(0);
        expect(roundNumber({ value: 1.5, precision: 401 })).toBeUndefined();
        expect(roundNumber({ value: 1.5, precision: -401 })).toBeUndefined();
    });

    it("has no answer for a bad value or precision", () => {
        expect(roundNumber(Number.NaN)).toBeUndefined();
        expect(roundNumber({ value: 1, precision: 0.5 })).toBeUndefined();
        expect(roundNumber({ value: 1, precision: -1e9 })).toBeUndefined();
    });
});
