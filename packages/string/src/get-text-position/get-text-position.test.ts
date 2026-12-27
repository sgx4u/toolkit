import { describe, expect, it } from "vitest";
import { getTextPosition } from "./get-text-position.js";

describe("getTextPosition", () => {
    it.each([
        ["", 0, 1, 1],
        ["ab", 1, 1, 2],
        ["ab", 2, 1, 3],
        ["a\nb", 1, 1, 2],
        ["a\nb", 2, 2, 1],
        ["a\r\nb", 1, 1, 2],
        ["a\r\nb", 2, 1, 2],
        ["\r\n", 0, 1, 1],
        ["a\r\nb", 3, 2, 1],
        ["a\rb", 2, 2, 1],
        ["a\n\n", 3, 3, 1],
        ["ab", -5, 1, 1],
        ["ab", 99, 1, 3],
        ["ab", Number.NaN, 1, 1],
        ["ab", 1.9, 1, 2],
    ])("finds %j at %d", (text, index, line, column) => {
        expect(getTextPosition({ text, index })).toEqual({ line, column });
    });

    it("counts both halves of \\r\\n in code units and code points", () => {
        const text = "a\r\nb";
        for (const unit of ["codeUnit", "codePoint"] as const) {
            expect(getTextPosition({ text, index: 2, unit }).column).toBe(3);
        }
    });

    it("counts the column in the unit asked for", () => {
        const text = "x\n👩‍🚀e\u0301=";
        const index = text.indexOf("=");
        expect(getTextPosition({ text, index }).column).toBe(3);
        expect(getTextPosition({ text, index, unit: "codePoint" }).column).toBe(
            6,
        );
        expect(getTextPosition({ text, index, unit: "codeUnit" }).column).toBe(
            8,
        );
    });

    it("puts an index inside a letter with an accent after it", () => {
        expect(getTextPosition({ text: "e\u0301b", index: 1 })).toEqual({
            line: 1,
            column: 2,
        });
    });
});
