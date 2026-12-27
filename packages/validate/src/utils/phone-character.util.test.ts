import { describe, expect, it } from "vitest";
import { readPhoneCharacter } from "./phone-character.util.js";

describe("readPhoneCharacter", () => {
    it("reads digits of several scripts as plain digits", () => {
        for (const zero of [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xe50, 0xff10]) {
            for (let value = 0; value < 10; value += 1) {
                const text = String.fromCharCode(zero + value);
                expect(readPhoneCharacter(text, 0)).toBe(String(value));
            }
        }
    });

    it("reads a plus, separators and everything else", () => {
        expect(readPhoneCharacter("\uff0b", 0)).toBe("+");
        for (const separator of " \t\u00a0\u061c\u1680\u205f\u202f\u2011\u2013\u202a\u202c\u30fc-./()") {
            expect(readPhoneCharacter(separator, 0)).toBe(" ");
        }
        for (const other of ["a", "\n", "\r", ",", "½", "²", "\ud835", ""]) {
            expect(readPhoneCharacter(other, 0)).toBeUndefined();
        }
    });
});
