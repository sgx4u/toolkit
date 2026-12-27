import { describe, expect, it } from "vitest";
import { encodeBase32 } from "./encode-base32.js";

describe("encodeBase32", () => {
    it("matches the RFC 4648 test vectors", () => {
        const vectors = [
            ["", ""],
            ["f", "MY======"],
            ["fo", "MZXQ===="],
            ["foo", "MZXW6==="],
            ["foob", "MZXW6YQ="],
            ["fooba", "MZXW6YTB"],
            ["foobar", "MZXW6YTBOI======"],
        ] as const;
        for (const [text, encoded] of vectors) {
            expect(encodeBase32(text)).toBe(encoded);
        }
    });

    it("writes bytes as they are and text as UTF-8", () => {
        expect(encodeBase32(new Uint8Array([255, 0]))).toBe("74AA====");
        expect(encodeBase32("é")).toBe(
            encodeBase32(new Uint8Array([195, 169])),
        );
    });

    it("writes the bytes of an ArrayBuffer", () => {
        const buffer = new Uint8Array([137, 80]).buffer;
        expect(encodeBase32(buffer)).toBe("RFIA====");
        expect(encodeBase32(new ArrayBuffer(0))).toBe("");
    });
});
