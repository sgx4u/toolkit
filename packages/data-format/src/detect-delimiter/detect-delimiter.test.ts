import { describe, expect, it } from "vitest";
import { detectDelimiter } from "./detect-delimiter.js";

describe("detectDelimiter", () => {
    it.each([
        ["a,b,c\n1,2,3", ","],
        ["a;b;c\r\n1;2;3\r\n", ";"],
        ["a\tb\n1\t2", "\t"],
        ["a|b\n1|2", "|"],
        ["name;price\nPen;1,50\nInk;3,20", ";"],
        ['name,note\nAda,"x;y;z\n1;2;3"', ","],
        ['"a;b";"c"\n"1,5";"2,5"', ";"],
        ["\uFEFF\n\nid;name\n\n1;Ada\n", ";"],
        ["just one column\nof text", ","],
        ["", ","],
        ['"open;quote', ","],
    ])("reads %j", (text, delimiter) => {
        expect(detectDelimiter(text)).toBe(delimiter);
    });

    it("takes the one with more fields on a tie", () => {
        expect(detectDelimiter("a,b;c;d\n1,2;3;4")).toBe(";");
    });

    it.each([
        ["a,b;c\n1,2;3", ","],
        ["a;b\tc\n1;2\t3", ";"],
        ["a\tb|c\n1\t2|3", "\t"],
    ])(
        "keeps the order of the delimiters on a full tie in %j",
        (text, first) => {
            expect(detectDelimiter(text)).toBe(first);
        },
    );

    it("looks only at the first rows", () => {
        const text = `${"a;b\n".repeat(30)}${"1,2,3\n".repeat(5000)}`;

        expect(detectDelimiter(text)).toBe(";");
    });
});
