import { describe, expect, expectTypeOf, it } from "vitest";
import { isNonEmptyArray } from "./is-non-empty-array.js";
import type { NonEmptyArrayType } from "./is-non-empty-array.type.js";

describe("isNonEmptyArray", () => {
    it("accepts an array with at least one item", () => {
        expect(isNonEmptyArray([1])).toBe(true);
        expect(isNonEmptyArray([1, 2])).toBe(true);
        expect(isNonEmptyArray([undefined])).toBe(true);
    });

    it("rejects an empty array", () => {
        expect(isNonEmptyArray([])).toBe(false);
    });

    it("rejects values that are not arrays", () => {
        expect(isNonEmptyArray(null)).toBe(false);
        expect(isNonEmptyArray(undefined)).toBe(false);
        expect(isNonEmptyArray({ length: 1, 0: 1 })).toBe(false);
        expect(isNonEmptyArray("text")).toBe(false);
        expect(isNonEmptyArray(new Uint8Array([1]))).toBe(false);
        expect(isNonEmptyArray(new Set([1]))).toBe(false);
    });

    it("does not mutate a frozen array", () => {
        const array = Object.freeze([1]);

        expect(isNonEmptyArray(array)).toBe(true);
        expect(array).toEqual([1]);
    });

    it("narrows an unknown value to a non-empty array", () => {
        const value: unknown = ["first"];
        if (!isNonEmptyArray(value)) throw new Error("expected an array");

        expectTypeOf(value).toEqualTypeOf<NonEmptyArrayType<unknown>>();
        expect(value[0]).toBe("first");
    });

    it("keeps the item type of an array", () => {
        const array: number[] = [1];
        if (isNonEmptyArray(array)) {
            expectTypeOf(array).toEqualTypeOf<[number, ...number[]]>();
        }

        const optional = [1] as number[] | undefined;
        if (isNonEmptyArray(optional)) {
            expectTypeOf(optional).toEqualTypeOf<[number, ...number[]]>();
        }
    });

    it("keeps the item type of a readonly array", () => {
        const array: readonly string[] = ["a"];
        if (isNonEmptyArray(array)) {
            expectTypeOf(array).toEqualTypeOf<readonly [string, ...string[]]>();
            expect(array[0]).toBe("a");
        }
    });
});
