import { describe, expect, it } from "vitest";
import { toArray } from "./to-array.js";

function* numbers(): Generator<number> {
    yield 1;
    yield 2;
}

describe("toArray", () => {
    it("copies an array into a new dense array", () => {
        const input = Object.freeze([1, 2]);
        const sparse: number[] = [];
        sparse[0] = 1;
        sparse[2] = 3;

        const result = toArray(input);
        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(input);
        expect(toArray([])).toEqual([]);
        expect(toArray([1])).toEqual([1]);
        expect(toArray(sparse)).toEqual([1, undefined, 3]);
    });

    it("copies strings, typed arrays, iterables, and array-like objects", () => {
        expect(toArray("text")).toEqual(["t", "e", "x", "t"]);
        expect(toArray("")).toEqual([]);
        expect(toArray(new Uint8Array([1]))).toEqual([1]);
        expect(toArray(new Set([1]))).toEqual([1]);
        expect(toArray(numbers())).toEqual([1, 2]);
        expect(toArray({ length: 3, 0: "a", 2: "c" })).toEqual([
            "a",
            undefined,
            "c",
        ]);
    });

    it("returns undefined for null, functions, and plain objects", () => {
        expect(toArray(null)).toBeUndefined();
        expect(toArray(undefined)).toBeUndefined();
        expect(toArray({})).toBeUndefined();
        expect(toArray(() => undefined)).toBeUndefined();
        expect(toArray(new DataView(new ArrayBuffer(8)))).toBeUndefined();
    });
});

describe("toArray with primitives that are not iterable", () => {
    it.each([
        { scenario: "a number", value: 5 },
        { scenario: "a boolean", value: true },
        { scenario: "a bigint", value: 5n },
    ])("returns undefined for $scenario", ({ value }) => {
        expect(toArray(value)).toBeUndefined();
    });

    it("returns undefined for an array-like longer than an array can be", () => {
        expect(toArray({ length: 2 ** 32 })).toBeUndefined();
        expect(toArray({ length: Number.MAX_SAFE_INTEGER })).toBeUndefined();
        expect(toArray({ length: 2, 0: "a" })).toEqual(["a", undefined]);
    });

    it("limits only a non-iterable array-like object to 1,000,000 items", () => {
        expect(toArray({ length: 1_000_001 })).toBeUndefined();
        expect(toArray({ length: 1e9 })).toBeUndefined();
        expect(toArray({ length: 2, 0: "a", 1: "b" })).toEqual(["a", "b"]);
        expect(toArray(new Uint8Array(1_000_001))).toHaveLength(1_000_001);
    });
});

describe("toArray at the result limit", () => {
    it("copies an array-like of exactly 1,000,000 and refuses 1,000,001", () => {
        expect(toArray({ length: 1_000_000 })).toHaveLength(1_000_000);
        expect(toArray({ length: 1_000_001 })).toBeUndefined();
    });
});
