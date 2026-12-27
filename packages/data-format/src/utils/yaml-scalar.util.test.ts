import { describe, expect, it } from "vitest";
import { createCursor } from "./yaml-cursor.util.js";
import { readBlockScalar, readPlain, readQuoted } from "./yaml-scalar.util.js";

describe("the YAML scalar readers", () => {
    it("folds plain text over lines", () => {
        expect(
            readPlain(createCursor("a\n b\n\n c # d", false), 0, false),
        ).toBe("a b\nc");
    });

    it.each([
        ['"a\\tb\\x41\\U0001F600"', "a\tbA😀"],
        ['"a  \n  b\n\n  c"', "a b\nc"],
        ['"a \\\n  b"', "a b"],
        ['"a\\\n\n  b"', "a\nb"],
        ["'a''b\\n'", "a'b\\n"],
    ])("reads the quoted text %j", (text, value) => {
        expect(readQuoted(createCursor(text, false), -1)).toBe(value);
    });

    it.each([
        ["|\n  a\n   b\n\n", "a\n b\n"],
        ["|-\n  a\n\n", "a"],
        ["|+\n  a\n\n", "a\n\n"],
        ["|2\n   a\n", " a\n"],
        [">\n  a\n  b\n\n  c\n   d\n  e\n", "a b\nc\n d\ne\n"],
        ["|\n", ""],
        ["|+\n\n", "\n"],
    ])("reads the block %j", (text, value) => {
        expect(readBlockScalar(createCursor(text, false), 0)).toBe(value);
    });
});
