import { describe, expect, expectTypeOf, it } from "vitest";
import { decodeBase64UrlToBytes } from "./decode-base64-url-to-bytes.js";

describe("decodeBase64UrlToBytes", () => {
    it("reads padded and unpadded text", () => {
        const bytes = new Uint8Array([251, 255]);
        expect(decodeBase64UrlToBytes("-_8")).toEqual(bytes);
        expect(decodeBase64UrlToBytes("-_8=")).toEqual(bytes);
        expect(decodeBase64UrlToBytes("-_\n8\n")).toEqual(bytes);
        expect(decodeBase64UrlToBytes("")).toEqual(new Uint8Array(0));
    });

    it("returns undefined for the standard alphabet or bad padding", () => {
        for (const text of ["+/8", "-_8==", "A", "-_=8"]) {
            expect(decodeBase64UrlToBytes(text)).toBeUndefined();
        }
    });

    it("types the bytes as Web Crypto, Blob and fetch take them", () => {
        expectTypeOf(decodeBase64UrlToBytes).returns.toEqualTypeOf<
            Uint8Array<ArrayBuffer> | undefined
        >();
    });
});
