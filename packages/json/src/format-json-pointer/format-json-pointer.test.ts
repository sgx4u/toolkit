import { describe, expect, it } from "vitest";
import { formatJsonPointer } from "./format-json-pointer.js";

describe("formatJsonPointer", () => {
    it.each([
        [["a/b", 0], "/a~1b/0"],
        [[], ""],
        [["~", ""], "/~0/"],
    ])("formats %j", (tokens, expected) => {
        expect(formatJsonPointer(Object.freeze(tokens))).toBe(expected);
    });
});
