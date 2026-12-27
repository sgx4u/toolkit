import { describe, expect, it } from "vitest";
import { readIsoMediaType } from "./iso-media.util.js";

const box = (major: string): Uint8Array =>
    Uint8Array.from(`\0\0\0\x10ftyp${major}\0\0\0\0`, (character) =>
        character.charCodeAt(0),
    );

describe("readIsoMediaType", () => {
    it("reads the major brand", () => {
        expect(readIsoMediaType(box("avif"))).toBe("image/avif");
        expect(readIsoMediaType(box("isom"))).toBe("video/mp4");
    });

    it("gives undefined for an unknown brand or a cut box", () => {
        expect(readIsoMediaType(box("abcd"))).toBeUndefined();
        expect(readIsoMediaType(box("avif").subarray(0, 12))).toBeUndefined();
    });
});
