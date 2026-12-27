import { describe, expect, it } from "vitest";
import { isBitmap, isIcon } from "./picture-header.util.js";

const bytes = (text: string): Uint8Array =>
    Uint8Array.from(text, (character) => character.charCodeAt(0));

describe("picture headers", () => {
    it("knows a BMP by its empty fields and header size", () => {
        expect(isBitmap(bytes(`BM${"\0".repeat(12)}\x28\0\0\0`))).toBe(true);
        expect(isBitmap(bytes("BMW sales report 2024"))).toBe(false);
    });

    it("knows an icon by where its first picture starts", () => {
        const header = "\0\0\x01\0\x01\0\x10\x10\0\0\x01\0\x20\0\x40\0\0\0";

        expect(isIcon(bytes(`${header}\x16\0\0\0`))).toBe(true);
        expect(isIcon(bytes(`\0\0\x01\0\x01\0${"\0".repeat(16)}`))).toBe(false);
    });
});
