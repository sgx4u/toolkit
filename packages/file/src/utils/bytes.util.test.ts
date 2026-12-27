import { describe, expect, it } from "vitest";
import { hasText, readBigEndian, readLittleEndian } from "./bytes.util.js";

const bytes = Uint8Array.from([0xff, 0, 0, 1]);

describe("bytes", () => {
    it("reads numbers in both byte orders without a sign", () => {
        expect(readBigEndian(bytes, 0, 4)).toBe(0xff000001);
        expect(readLittleEndian(bytes, 0, 4)).toBe(0x010000ff);
    });

    it("gives NaN past the end", () => {
        expect(readBigEndian(bytes, 3, 2)).toBeNaN();
        expect(readLittleEndian(bytes, 4, 1)).toBeNaN();
        expect(readBigEndian(bytes, Number.NaN, 4)).toBeNaN();
        expect(readLittleEndian(bytes, Number.NaN, 4)).toBeNaN();
    });

    it("compares characters with bytes", () => {
        expect(hasText(bytes, 0, "\xff\0")).toBe(true);
        expect(hasText(bytes, 3, "\x01\0")).toBe(false);
        expect(hasText(bytes, 1, "a")).toBe(false);
    });
});
