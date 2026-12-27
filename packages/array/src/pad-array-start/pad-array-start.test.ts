import { describe, expect, it } from "vitest";
import { padArrayStart } from "./pad-array-start.js";

describe("padArrayStart", () => {
    it("pads the start up to length", () => {
        expect(padArrayStart({ array: [1, 2], length: 4, value: 0 })).toEqual([
            0, 0, 1, 2,
        ]);
    });

    it("pads an empty array", () => {
        expect(padArrayStart({ array: [], length: 2, value: 1 })).toEqual([
            1, 1,
        ]);
        expect(padArrayStart({ array: [], length: 0, value: 1 })).toEqual([]);
    });

    it("copies an array that is already long enough", () => {
        const array = [1, 2, 3];
        const equal = padArrayStart({ array, length: 3, value: 0 });
        const shorter = padArrayStart({ array, length: 1, value: 0 });

        expect(equal).toEqual([1, 2, 3]);
        expect(shorter).toEqual([1, 2, 3]);
        expect(equal).not.toBe(array);
    });

    it("pads one slot when length is one past the array", () => {
        expect(padArrayStart({ array: [1], length: 2, value: 0 })).toEqual([
            0, 1,
        ]);
    });

    it("stores the same value reference in every added slot", () => {
        const value = { id: 1 };
        const result = padArrayStart({ array: [], length: 2, value });

        expect(result[0]).toBe(value);
        expect(result[1]).toBe(value);
    });

    it("does not mutate the input", () => {
        const array = [1, 2];
        padArrayStart({ array, length: 4, value: 0 });

        expect(array).toEqual([1, 2]);
    });

    it("builds exactly 1,000,000 added items and rejects one more", () => {
        const result = padArrayStart({
            array: [],
            length: 1_000_000,
            value: 0,
        });

        expect(result).toHaveLength(1_000_000);
        expect(() =>
            padArrayStart({ array: [], length: 1_000_001, value: 0 }),
        ).toThrow(
            new RangeError(
                "padArrayStart: the call would create more than 1000000 items",
            ),
        );
    });

    it.each([Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for length %s",
        (length) => {
            expect(() =>
                padArrayStart({ array: [1], length, value: 0 }),
            ).toThrow(RangeError);
        },
    );

    it("throws RangeError for a fractional length", () => {
        expect(() =>
            padArrayStart({ array: [1, 2], length: 4.5, value: 0 }),
        ).toThrow(
            new RangeError(
                "padArrayStart: length must be an integer, received 4.5",
            ),
        );
    });
});
