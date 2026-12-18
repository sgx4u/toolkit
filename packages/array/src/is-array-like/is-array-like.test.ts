import { describe, expect, it } from "vitest";
import { isArrayLike } from "./is-array-like.js";

describe("isArrayLike", () => {
    it("accepts arrays, typed arrays and strings", () => {
        expect(isArrayLike([])).toBe(true);
        expect(isArrayLike([1, 2])).toBe(true);
        expect(isArrayLike(new Uint8Array(2))).toBe(true);
        expect(isArrayLike("text")).toBe(true);
        expect(isArrayLike("")).toBe(true);
    });

    it("accepts an object with a valid length", () => {
        expect(isArrayLike({ length: 0 })).toBe(true);
        expect(isArrayLike({ length: 2 })).toBe(true);
        expect(isArrayLike({ length: Number.MAX_SAFE_INTEGER })).toBe(true);
    });

    it("rejects a length that is not a safe non-negative integer", () => {
        expect(isArrayLike({ length: -1 })).toBe(false);
        expect(isArrayLike({ length: 1.5 })).toBe(false);
        expect(isArrayLike({ length: Number.NaN })).toBe(false);
        expect(isArrayLike({ length: Number.MAX_SAFE_INTEGER + 1 })).toBe(
            false,
        );
        expect(isArrayLike({ length: "2" })).toBe(false);
    });

    it("rejects values without a length", () => {
        expect(isArrayLike({})).toBe(false);
        expect(isArrayLike(null)).toBe(false);
        expect(isArrayLike(undefined)).toBe(false);
        expect(isArrayLike(3)).toBe(false);
        expect(isArrayLike(new Set([1]))).toBe(false);
    });

    it("rejects functions, even with a length", () => {
        expect(isArrayLike(() => undefined)).toBe(false);
        expect(isArrayLike((first: number) => first)).toBe(false);
    });

    it("narrows to ArrayLike", () => {
        const value: unknown = [1, 2];
        if (!isArrayLike(value)) throw new Error("expected array-like");

        expect(value.length).toBe(2);
        expect(value[0]).toBe(1);
    });
});
