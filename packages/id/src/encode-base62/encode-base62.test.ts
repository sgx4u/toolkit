import { describe, expect, it } from "vitest";
import { decodeBase62 } from "../decode-base62/decode-base62.js";
import { encodeBase62 } from "./encode-base62.js";

describe("encodeBase62", () => {
    it("writes numbers without leading zeros", () => {
        expect(
            [0n, 9n, 10n, 36n, 61n, 62n, 1000000n].map(encodeBase62),
        ).toEqual(["0", "9", "A", "a", "z", "10", "4C92"]);
    });

    it("writes long numbers that read back", () => {
        for (const value of [62n ** 10n, 62n ** 40n - 1n, 3n ** 5000n]) {
            expect(decodeBase62(encodeBase62(value))).toBe(value);
        }
    });

    it("writes bytes at the width of their length", () => {
        expect(encodeBase62(new Uint8Array([]))).toBe("");
        expect(encodeBase62(new Uint8Array([0]))).toBe("00");
        expect(encodeBase62(new Uint8Array(16))).toBe("0".repeat(22));
        for (let length = 1; length <= 80; length += 1) {
            const bytes = new Uint8Array(length).fill(255);
            const text = encodeBase62(bytes);

            expect(decodeBase62({ text, byteLength: length })).toEqual(bytes);
        }
    });

    it("refuses a negative number", () => {
        expect(() => encodeBase62(-1n)).toThrow(RangeError);
    });
});
