import { describe, expect, it } from "vitest";
import { decodeHex } from "../decode-hex/decode-hex.js";
import { encodeHex } from "./encode-hex.js";

describe("encodeHex", () => {
    it("encodes text as lowercase hexadecimal", () => {
        expect(encodeHex("A")).toBe("41");
        expect(encodeHex("hi")).toBe("6869");
        expect(encodeHex("")).toBe("");
        expect(decodeHex(encodeHex("😀") as string)).toBe("😀");
    });

    it("encodes unicode text", () => {
        expect(encodeHex("👨‍👩‍👧")).toBe("f09f91a8e2808df09f91a9e2808df09f91a7");
        expect(encodeHex("e\u0301")).toBe("65cc81");
        expect(encodeHex("\uD800")).toBe("efbfbd");
    });

    it("writes bytes as they are", () => {
        expect(encodeHex(new Uint8Array([0, 15, 255]))).toBe("000fff");
        expect(encodeHex(new Uint8Array([1, 2, 3]).subarray(1))).toBe("0203");
    });

    it("writes the bytes of an ArrayBuffer", () => {
        const buffer = new Uint8Array([137, 80]).buffer;
        expect(encodeHex(buffer)).toBe("8950");
        expect(encodeHex(new ArrayBuffer(0))).toBe("");
    });
});
