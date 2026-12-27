import { describe, expect, it } from "vitest";
import { isDotListed, writeClassSource } from "./class-source.util.js";

describe("class source", () => {
    it("escapes the members and never takes /", () => {
        const source = writeClassSource({
            kind: "characterClass",
            negated: true,
            ranges: [["]", "]"]],
        });
        expect(new RegExp(`^${source}$`).test("a")).toBe(true);
        expect(new RegExp(`^${source}$`).test("]")).toBe(false);
        expect(new RegExp(`^${source}$`).test("/")).toBe(false);
    });

    it("lists the dot only on its own in a class that is not negated", () => {
        const node = { kind: "characterClass", negated: false } as const;
        expect(isDotListed({ ...node, ranges: [[".", "."]] })).toBe(true);
        expect(isDotListed({ ...node, ranges: [["!", "/"]] })).toBe(false);
        expect(
            isDotListed({ ...node, negated: true, ranges: [[".", "."]] }),
        ).toBe(false);
    });
});
