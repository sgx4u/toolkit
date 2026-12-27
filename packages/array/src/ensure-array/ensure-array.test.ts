import { describe, expect, it } from "vitest";
import { ensureArray } from "./ensure-array.js";

describe("ensureArray", () => {
    it("returns [] for null and undefined", () => {
        expect(ensureArray(null)).toEqual([]);
        expect(ensureArray(undefined)).toEqual([]);
    });

    it("copies an array", () => {
        const array = [1, 2];
        const result = ensureArray(array);

        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(array);
        expect(array).toEqual([1, 2]);
    });

    it("copies an empty array", () => {
        const array: number[] = [];

        expect(ensureArray(array)).toEqual([]);
        expect(ensureArray(array)).not.toBe(array);
    });

    it("wraps a single item, keeping falsy values", () => {
        expect(ensureArray(0)).toEqual([0]);
        expect(ensureArray(false)).toEqual([false]);
        expect(ensureArray("")).toEqual([""]);
        expect(ensureArray("text")).toEqual(["text"]);
    });

    it("wraps a typed array and an object as one item", () => {
        const typed = new Uint8Array([1, 2]);
        const object = { a: 1 };

        expect(ensureArray(typed)[0]).toBe(typed);
        expect(ensureArray(typed)).toHaveLength(1);
        expect(ensureArray(object)[0]).toBe(object);
    });

    it("keeps a nested array as one item of an outer array", () => {
        const inner = [1];

        expect(ensureArray([inner])[0]).toBe(inner);
    });
});
