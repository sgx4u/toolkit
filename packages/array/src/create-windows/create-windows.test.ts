import { describe, expect, it } from "vitest";
import { createWindows } from "./create-windows.js";

describe("createWindows", () => {
    it("slides by 1 and returns only full windows by default", () => {
        expect(createWindows({ array: [1, 2, 3, 4], size: 2 })).toEqual([
            [1, 2],
            [2, 3],
            [3, 4],
        ]);
    });

    it("keeps the short windows at the end when partial is true", () => {
        expect(
            createWindows({ array: [1, 2, 3, 4], size: 2, partial: true }),
        ).toEqual([[1, 2], [2, 3], [3, 4], [4]]);
        expect(
            createWindows({
                array: [1, 2, 3, 4],
                size: 3,
                step: 2,
                partial: true,
            }),
        ).toEqual([
            [1, 2, 3],
            [3, 4],
        ]);
        expect(
            createWindows({ array: [1, 2], size: 5, step: 5, partial: true }),
        ).toEqual([[1, 2]]);
    });

    it("moves by step", () => {
        expect(
            createWindows({ array: [1, 2, 3, 4], size: 3, step: 2 }),
        ).toEqual([[1, 2, 3]]);
        expect(
            createWindows({ array: [1, 2, 3, 4], size: 2, step: 2 }),
        ).toEqual([
            [1, 2],
            [3, 4],
        ]);
    });

    it("leaves gaps when step is larger than size", () => {
        expect(
            createWindows({ array: [1, 2, 3, 4, 5], size: 1, step: 2 }),
        ).toEqual([[1], [3], [5]]);
    });

    it("returns no windows when none fit", () => {
        expect(createWindows({ array: [1, 2], size: 3 })).toEqual([]);
    });

    it("returns no windows for an empty array", () => {
        expect(createWindows({ array: [], size: 2 })).toEqual([]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2, 3];
        const windows = createWindows({ array, size: 3 });

        expect(array).toEqual([1, 2, 3]);
        expect(windows[0]).toEqual(array);
        expect(windows[0]).not.toBe(array);
    });

    it("throws RangeError when size is not a positive integer", () => {
        for (const size of [0, -1, 1.5, Number.NaN, Infinity]) {
            expect(() => createWindows({ array: [1], size })).toThrow(
                RangeError,
            );
        }
        expect(() => createWindows({ array: [1], size: 0 })).toThrow(
            "createWindows: size must be a positive integer, received 0",
        );
    });

    it("throws RangeError when step is not a positive integer", () => {
        for (const step of [0, -1, 1.5, Number.NaN, Infinity]) {
            expect(() => createWindows({ array: [1], size: 1, step })).toThrow(
                RangeError,
            );
        }
        expect(() => createWindows({ array: [1], size: 1, step: 0 })).toThrow(
            "createWindows: step must be a positive integer, received 0",
        );
    });
});
