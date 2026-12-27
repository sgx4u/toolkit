import { describe, expect, it } from "vitest";
import { decodeDigest, encodeDigest } from "./digest-text.util.js";

describe("digest text", () => {
    it.each([
        ["hex", "fbff"],
        ["base64", "+/8="],
        ["base64url", "-_8"],
    ] as const)("writes and reads %s", (encoding, text) => {
        const bytes = new Uint8Array([251, 255]);

        expect(encodeDigest(bytes, encoding)).toBe(text);
        expect(decodeDigest(text, encoding)).toEqual(bytes);
    });
});
