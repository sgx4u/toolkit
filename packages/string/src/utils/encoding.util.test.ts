import { describe, expect, it } from "vitest";
import {
    decodeBase64Bytes,
    decodeHexBytes,
    decodeUtf8,
    encodeBase64Bytes,
    encodeUtf8,
    removeAsciiWhitespace,
    stripTrailingEquals,
    toBytes,
} from "./encoding.util.js";

describe("encoding", () => {
    it("reads and writes bytes", () => {
        expect(
            encodeBase64Bytes({
                bytes: new Uint8Array([104, 105]),
                urlSafe: false,
            }),
        ).toBe("aGk=");
        expect(decodeBase64Bytes({ text: "aGk=", urlSafe: false })).toEqual(
            new Uint8Array([104, 105]),
        );
        expect(decodeHexBytes("41")).toEqual(new Uint8Array([65]));
        expect(removeAsciiWhitespace(" a\t\n\f\rb ")).toBe("ab");
        expect(removeAsciiWhitespace("a\u00a0b")).toBe("a\u00a0b");
        expect(stripTrailingEquals("a=b==")).toBe("a=b");
        expect(toBytes(new Uint8Array([65]).buffer)).toEqual(
            new Uint8Array([65]),
        );
        expect(
            toBytes(new Uint16Array([0x4142]) as unknown as ArrayBuffer),
        ).toHaveLength(2);
        expect(toBytes(new Uint8Array([1, 2, 3]).subarray(1))).toEqual(
            new Uint8Array([2, 3]),
        );
        expect(toBytes("A")).toEqual(new Uint8Array([65]));
        expect(decodeUtf8(encodeUtf8("A"))).toBe("A");
        expect(decodeUtf8(new Uint8Array([0xff]))).toBeUndefined();
        expect(decodeHexBytes("4")).toBeUndefined();
        expect(decodeHexBytes("zz")).toBeUndefined();
        expect(decodeBase64Bytes({ text: "aGk", urlSafe: true })).toEqual(
            new Uint8Array([104, 105]),
        );
        expect(
            encodeBase64Bytes({
                bytes: new Uint8Array([104, 105]),
                urlSafe: true,
            }),
        ).toBe("aGk");
        expect(
            encodeBase64Bytes({ bytes: new Uint8Array([97]), urlSafe: false }),
        ).toBe("YQ==");
        expect(
            encodeBase64Bytes({
                bytes: new Uint8Array([97, 98]),
                urlSafe: false,
            }),
        ).toBe("YWI=");
    });
});
