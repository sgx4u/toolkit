import { describe, expect, it } from "vitest";
import { parseJsonPointer } from "./parse-json-pointer.js";

describe("parseJsonPointer", () => {
    it.each([
        ["", []],
        ["/", [""]],
        ["/a~1b/0", ["a/b", "0"]],
        ["/~01", ["~1"]],
        ["a", undefined],
        ["/~2", undefined],
    ])("parses %j", (pointer, expected) => {
        expect(parseJsonPointer(pointer)).toEqual(expected);
    });
});
