import { describe, expect, it } from "vitest";
import { joinClassNames } from "./join-class-names.js";

describe("joinClassNames", () => {
    it.each([
        [["a", "b"], "a b"],
        [["a", false, null, undefined, 0, "", "b"], "a b"],
        [[true, 1, 2n], "1 2"],
        [[{ a: true, b: 0, c: "x", "": true }], "a c"],
        [["a", ["b", [], [{ c: 1, d: null }]]], "a b c"],
        [["p-2 m-1", { "text-red md:p-4": true }], "p-2 m-1 text-red md:p-4"],
        [["a", "a"], "a a"],
        [[], ""],
        [[{}, []], ""],
    ])("joins %o", (values, expected) => {
        expect(joinClassNames(...values)).toBe(expected);
    });
});
