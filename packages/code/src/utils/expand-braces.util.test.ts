import { describe, expect, it } from "vitest";
import { expandBraces } from "./expand-braces.util.js";

describe("expandBraces", () => {
    it("expands choices and number ranges, outer group first", () => {
        expect(expandBraces("a{b,c{1..2}}")).toEqual(["ab", "ac1", "ac2"]);
        expect(expandBraces("{08..10}")).toEqual(["08", "09", "10"]);
        expect(expandBraces("[{a,b}]\\{c,d}{e}")).toEqual([
            "[{a,b}]\\{c,d}{e}",
        ]);
    });

    it("makes braces inside an extended group more options", () => {
        expect(expandBraces("!(*.{test,spec}).ts")).toEqual([
            "!(*.test|*.spec).ts",
        ]);
        expect(expandBraces("@(x{a,@(b|{1..2})}|y){c,d}")).toEqual([
            "@(xa|x@(b|1|2)|y)c",
            "@(xa|x@(b|1|2)|y)d",
        ]);
        expect(expandBraces("a({b,c})")).toEqual(["a(b)", "a(c)"]);
        expect(expandBraces("@({a/b,c})")).toEqual(["@(a/b)", "@(c)"]);
    });

    it("gives undefined past the limits", () => {
        expect(expandBraces("{1..256}")).toHaveLength(256);
        expect(expandBraces("{1..257}")).toBeUndefined();
        expect(expandBraces("{a,b}".repeat(9))).toBeUndefined();
        expect(expandBraces("@({1..200}|{1..100})")).toBeUndefined();
        expect(expandBraces("@({1..257})")).toBeUndefined();
        const nested = `${"@(".repeat(65)}{a,b}${")".repeat(65)}`;
        expect(expandBraces(nested)).toBeUndefined();
    });
});
