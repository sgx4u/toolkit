import { describe, expect, it } from "vitest";
import {
    joinLinesWithBreaks,
    readLineBreaks,
    removeCommonIndent,
    splitLineTexts,
} from "./lines.util.js";

describe("splitLineTexts", () => {
    it("splits on the three line breaks", () => {
        expect(splitLineTexts("a\nb\r\nc\rd")).toEqual(["a", "b", "c", "d"]);
        expect(splitLineTexts("")).toEqual([""]);
        expect(splitLineTexts("a\n")).toEqual(["a", ""]);
    });
});

describe("readLineBreaks", () => {
    it("keeps each original ending", () => {
        expect(readLineBreaks("a\r\nb\nc\rd")).toEqual(["\r\n", "\n", "\r"]);
        expect(readLineBreaks("a")).toEqual([]);
    });
});

describe("joinLinesWithBreaks", () => {
    it("puts the original breaks back", () => {
        expect(joinLinesWithBreaks(["a", "b"], ["\r\n"])).toBe("a\r\nb");
        expect(
            joinLinesWithBreaks(["a", undefined as unknown as string], []),
        ).toBe("a");
    });
});

describe("removeCommonIndent", () => {
    it("strips the shared indent of every line", () => {
        expect(removeCommonIndent("  a\n    b", false)).toBe("a\n  b");
    });

    it("keeps an unindented first line", () => {
        expect(removeCommonIndent("a\n  b\n   c", true)).toBe("a\nb\n c");
    });
});
