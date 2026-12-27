import { describe, expect, it } from "vitest";
import { readAnsiQuoted } from "./read-ansi-quoted.util.js";

/** The text of the quote whose body is `body`. */
function decode(body: string): string | undefined {
    return readAnsiQuoted(`${body}'`, 0)?.value;
}

describe("readAnsiQuoted", () => {
    it("reads the escapes bash defines", () => {
        expect(decode(String.raw`\a\b\e\E\f\n\r\t\v`)).toBe(
            "\u0007\b\u001B\u001B\f\n\r\t\v",
        );
        expect(decode(String.raw`\\\'\"\?`)).toBe(`\\'"?`);
        expect(decode(String.raw`\101\x41\x{41}\u0041\U00000041`)).toBe(
            "AAAAA",
        );
        expect(decode(String.raw`\1012\x414\x{141}\x{41z`)).toBe("A2A4AAz");
        expect(decode(String.raw`\cA\ca\c[\c?\c\\x`)).toBe(
            "\u0001\u0001\u001B\u007F\u001Cx",
        );
    });

    it("joins bytes as UTF-8", () => {
        expect(decode(String.raw`\xc3\xa9`)).toBe("é");
        expect(decode(String.raw`\303\251!\u00e9`)).toBe("é!é");
        expect(decode(String.raw`\U1F600`)).toBe("😀");
    });

    it("keeps the backslash of an unknown escape", () => {
        expect(decode(String.raw`\q\x\u\U\8\c`)).toBe(String.raw`\q\x\u\U\8\c`);
    });

    it("ends the text at a NUL", () => {
        for (const body of [
            String.raw`a\0b`,
            String.raw`a\x00b`,
            String.raw`a\u0000b`,
            String.raw`a\c@b`,
            String.raw`a\x{}b`,
        ]) {
            expect(decode(body)).toBe("a");
        }
    });

    it("gives the index after the closing quote", () => {
        expect(readAnsiQuoted(String.raw`a\'b' c`, 0)).toEqual({
            value: "a'b",
            next: 5,
        });
    });

    it("returns undefined for an open quote or bytes that are not text", () => {
        expect(readAnsiQuoted("abc", 0)).toBeUndefined();
        expect(readAnsiQuoted(String.raw`abc\'`, 0)).toBeUndefined();
        for (const body of [
            String.raw`\xff`,
            String.raw`\xc3a`,
            String.raw`\ud800`,
            String.raw`\U110000`,
            String.raw`\cé`,
        ]) {
            expect(decode(body)).toBeUndefined();
        }
    });
});
