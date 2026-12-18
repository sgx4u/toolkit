import { describe, expect, it } from "vitest";
import { isTypedArray } from "./is-typed-array.js";

describe("isTypedArray", () => {
    it.each([
        new Int8Array(1),
        new Uint8Array(1),
        new Uint8ClampedArray(1),
        new Int16Array(1),
        new Uint16Array(1),
        new Int32Array(1),
        new Uint32Array(1),
        new Float32Array(1),
        new Float64Array(1),
        new BigInt64Array(1),
        new BigUint64Array(1),
    ])("accepts %o", (value) => {
        expect(isTypedArray(value)).toBe(true);
    });

    it("accepts an empty typed array", () => {
        expect(isTypedArray(new Uint8Array())).toBe(true);
    });

    it("rejects a DataView and an ArrayBuffer", () => {
        expect(isTypedArray(new DataView(new ArrayBuffer(8)))).toBe(false);
        expect(isTypedArray(new ArrayBuffer(8))).toBe(false);
    });

    it("rejects ordinary arrays and other values", () => {
        expect(isTypedArray([1])).toBe(false);
        expect(isTypedArray({ length: 1, 0: 1 })).toBe(false);
        expect(isTypedArray(new Set([1]))).toBe(false);
        expect(isTypedArray("text")).toBe(false);
        expect(isTypedArray(null)).toBe(false);
        expect(isTypedArray(undefined)).toBe(false);
    });

    it("narrows to the typed array union", () => {
        const value: unknown = new Uint8Array([7]);
        if (!isTypedArray(value)) throw new Error("expected a typed array");

        expect(value.length).toBe(1);
    });
});
