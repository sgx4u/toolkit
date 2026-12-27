import { describe, expect, it } from "vitest";
import { escapeSegment, resolvePointer } from "./json-pointer.util.js";

describe("resolvePointer", () => {
    const root = {
        $defs: { "a/b~c": 1, "List<string>": 2, "100%": 3 },
        anyOf: [4],
    };

    it.each([
        ["#", root],
        ["#/$defs/a~1b~0c", 1],
        ["#/$defs/List%3Cstring%3E", 2],
        ["#/$defs/100%", 3],
        ["#/anyOf/0", 4],
        ["#/$defs/missing", undefined],
        ["#/$defs/%", undefined],
        ["#/$defs/__proto__", undefined],
        ["#/$defs/to%53tring", undefined],
        ["#/anyOf/0/x", undefined],
        ["#name", undefined],
        ["other.json#/a", undefined],
    ])("reads %s", (reference, expected) => {
        expect(resolvePointer(reference, root)).toBe(expected);
    });
});

describe("escapeSegment", () => {
    it("escapes ~ before /", () => {
        expect(escapeSegment("a/b~c")).toBe("a~1b~0c");
    });
});
