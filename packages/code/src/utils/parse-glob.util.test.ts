import { describe, expect, it } from "vitest";
import { parseGlob, stripDotSlash } from "./parse-glob.util.js";

describe("parseGlob", () => {
    it("reads the leading ! and ./", () => {
        expect(parseGlob("!./a")).toEqual({
            isNegated: true,
            matchesEmpty: false,
            alternatives: [[{ kind: "literal", value: "a" }]],
        });
        expect(parseGlob("!!a").isNegated).toBe(false);
        expect(parseGlob("!(a)").isNegated).toBe(false);
        expect(stripDotSlash("././a/./b")).toBe("a/./b");
    });

    it("gives no alternatives past a limit", () => {
        expect(parseGlob("!(a)".repeat(33)).alternatives).toBeUndefined();
    });
});
