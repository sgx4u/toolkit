import { describe, expect, it } from "vitest";
import { splitOnce } from "./split-once.js";

describe("splitOnce", () => {
    it("splits once from either end", () => {
        expect(splitOnce({ text: "a-b-c", separator: "-" })).toEqual([
            "a",
            "b-c",
        ]);
        expect(
            splitOnce({ text: "a-b-c", separator: "-", from: "end" }),
        ).toEqual(["a-b", "c"]);
        expect(splitOnce({ text: "abc", separator: "-" })).toBeUndefined();
        expect(splitOnce({ text: "a", separator: "" })).toBeUndefined();
        expect(splitOnce({ text: "a-b-c", separator: "" })).toBeUndefined();
    });

    it.each([
        { text: "", expected: undefined },
        { text: "👨‍👩‍👧", expected: undefined },
        { text: "e\u0301", expected: undefined },
        { text: "مرحبا", expected: undefined },
        { text: "你好", expected: undefined },
    ])(
        "returns undefined for $text without the separator",
        ({ text, expected }) => {
            expect(splitOnce({ text, separator: "-" })).toBe(expected);
        },
    );

    it("skips a separator inside a grapheme", () => {
        expect(splitOnce({ text: "e\u0301=e=b", separator: "e" })).toEqual([
            "e\u0301=",
            "=b",
        ]);
        expect(
            splitOnce({ text: "a=e\u0301", separator: "e", from: "end" }),
        ).toBeUndefined();
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a-b-c", separator: "-" });
        expect(splitOnce(input)).toEqual(["a", "b-c"]);
        expect(input).toEqual({ text: "a-b-c", separator: "-" });
    });

    it("returns a new pair", () => {
        const result = splitOnce({ text: "a-b", separator: "-" });
        expect(result).toEqual(["a", "b"]);
        if (result !== undefined) result[0] = "z";
        expect(splitOnce({ text: "a-b", separator: "-" })).toEqual(["a", "b"]);
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}-b`;
        const started = Date.now();
        expect(splitOnce({ text, separator: "-" })).toEqual([
            "a".repeat(100_000),
            "b",
        ]);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
