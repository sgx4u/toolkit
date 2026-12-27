import { describe, expect, expectTypeOf, it } from "vitest";
import { decodeHexToBytes } from "./decode-hex-to-bytes.js";

describe("decodeHexToBytes", () => {
    it("reads bytes that are not UTF-8", () => {
        expect(decodeHexToBytes("00ffAb")).toEqual(
            new Uint8Array([0, 255, 171]),
        );
        expect(decodeHexToBytes("")).toEqual(new Uint8Array(0));
    });

    it("returns undefined for text that is not hexadecimal", () => {
        for (const text of ["abc", "zz", "0x00", "00 ff"]) {
            expect(decodeHexToBytes(text)).toBeUndefined();
        }
    });

    it("types the bytes as Web Crypto, Blob and fetch take them", () => {
        expectTypeOf(decodeHexToBytes).returns.toEqualTypeOf<
            Uint8Array<ArrayBuffer> | undefined
        >();
    });
});
