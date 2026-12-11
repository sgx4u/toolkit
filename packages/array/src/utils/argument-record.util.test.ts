import { describe, expect, it } from "vitest";
import { readArraysArguments } from "./argument-record.util.js";

describe("readArraysArguments", () => {
    it("reads a bare list of arrays as { arrays }", () => {
        const arrays = [[1], [2]];
        expect(readArraysArguments(arrays)).toEqual({ arrays });
    });

    it("returns an arguments object as it is", () => {
        const input = { arrays: [[1]] };
        expect(readArraysArguments(input)).toBe(input);
    });

    it("returns undefined for a non-object", () => {
        expect(readArraysArguments(null)).toBeUndefined();
        expect(readArraysArguments("ab")).toBeUndefined();
    });
});
