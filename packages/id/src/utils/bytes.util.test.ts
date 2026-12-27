import { describe, expect, it } from "vitest";
import { bytesToBigInt } from "./bytes.util.js";

describe("bytesToBigInt", () => {
    it("reads big-endian bytes", () => {
        expect(bytesToBigInt(new Uint8Array([0]))).toBe(0n);
        expect(bytesToBigInt(new Uint8Array([1, 0]))).toBe(256n);
    });
});
