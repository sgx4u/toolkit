import { describe, expect, it, vi } from "vitest";
import { replaceItem } from "./replace-item.js";

describe("replaceItem", () => {
    it("replaces only the first match by default", () => {
        expect(
            replaceItem({ array: [1, 2, 1], item: 1, replacement: 9 }),
        ).toEqual([9, 2, 1]);
    });

    it("replaces every match when all is true", () => {
        expect(
            replaceItem({
                array: [1, 2, 1],
                item: 1,
                replacement: 9,
                all: true,
            }),
        ).toEqual([9, 2, 9]);
    });

    it("replaces only the first match when all is false", () => {
        expect(
            replaceItem({
                array: [1, 1],
                item: 1,
                replacement: 9,
                all: false,
            }),
        ).toEqual([9, 1]);
    });

    it("matches NaN under SameValueZero", () => {
        expect(
            replaceItem({
                array: [Number.NaN, 1],
                item: Number.NaN,
                replacement: 0,
            }),
        ).toEqual([0, 1]);
    });

    it("uses equals with the array item as left and item as right", () => {
        const equals = vi.fn(
            ({ left, right }: { left: string; right: string }) =>
                left.toLowerCase() === right,
        );

        expect(
            replaceItem({
                array: ["A", "b"],
                item: "b",
                replacement: "x",
                equals,
            }),
        ).toEqual(["A", "x"]);
        expect(equals).toHaveBeenNthCalledWith(1, { left: "A", right: "b" });
    });

    it("returns an equal copy when nothing matches", () => {
        const array = [1, 2];
        const result = replaceItem({
            array,
            item: 3,
            replacement: 9,
            all: true,
        });

        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(array);
    });

    it("returns an empty array for an empty array", () => {
        expect(replaceItem({ array: [], item: 1, replacement: 2 })).toEqual([]);
    });

    it("does not mutate the input", () => {
        const array = [1, 1];
        replaceItem({ array, item: 1, replacement: 9, all: true });

        expect(array).toEqual([1, 1]);
    });

    it("stops comparing at the first match without all", () => {
        const equals = vi.fn(
            ({ left, right }: { left: number; right: number }) =>
                left === right,
        );

        replaceItem({ array: [1, 2, 1, 1], item: 1, replacement: 9, equals });

        expect(equals).toHaveBeenCalledTimes(1);
    });
});
