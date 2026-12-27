import { describe, expect, expectTypeOf, it } from "vitest";
import { encodeBase64 } from "../encode-base64/encode-base64.js";
import { decodeBase64ToBytes } from "./decode-base64-to-bytes.js";

describe("decodeBase64ToBytes", () => {
    it("reads bytes that are not UTF-8", () => {
        expect(decodeBase64ToBytes("iVBORw0KGgo=")).toEqual(
            new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
        );
        expect(decodeBase64ToBytes("iVA")).toEqual(new Uint8Array([137, 80]));
        expect(decodeBase64ToBytes("")).toEqual(new Uint8Array(0));
    });

    it("skips ASCII whitespace and line breaks", () => {
        expect(decodeBase64ToBytes(" aG\r\nk\t=\f\n")).toEqual(
            new Uint8Array([104, 105]),
        );
        expect(decodeBase64ToBytes("\n")).toEqual(new Uint8Array(0));
        expect(decodeBase64ToBytes("aG\u00a0k")).toBeUndefined();
    });

    it("returns undefined for a bad alphabet, length or padding", () => {
        for (const text of ["@@@", "A", "YQ=", "=", "YQ=a", "a-b_"]) {
            expect(decodeBase64ToBytes(text)).toBeUndefined();
        }
    });

    it("reads back large binary data", () => {
        const bytes = Uint8Array.from(
            { length: 100_000 },
            (_, index) => index % 256,
        );
        expect(decodeBase64ToBytes(encodeBase64(bytes))).toEqual(bytes);
    });

    it("types the bytes as Web Crypto, Blob and fetch take them", () => {
        expectTypeOf(decodeBase64ToBytes).returns.toEqualTypeOf<
            Uint8Array<ArrayBuffer> | undefined
        >();
    });
});
