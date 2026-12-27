import { describe, expect, it } from "vitest";
import { splitLines } from "./split-lines.js";

describe("splitLines", () => {
    it("splits on all three newlines", () => {
        expect(splitLines("a\nb\r\nc\rd")).toEqual(["a", "b", "c", "d"]);
        expect(splitLines({ text: "a\n\nb", omitEmpty: true })).toEqual([
            "a",
            "b",
        ]);
        expect(splitLines("")).toEqual([""]);
        expect(splitLines("a\n")).toEqual(["a", ""]);
        expect(splitLines({ text: "a\n", omitEmpty: true })).toEqual(["a"]);
        expect(splitLines({ text: " \n", omitEmpty: true })).toEqual([" "]);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: ["👨\u200d👩\u200d👧"] },
        { input: "e\u0301", expected: ["e\u0301"] },
        { input: "\uD800", expected: ["\uD800"] },
        { input: "مرحبا", expected: ["مرحبا"] },
        { input: "你好", expected: ["你好"] },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(splitLines(input)).toEqual(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a\nb", omitEmpty: false });
        expect(splitLines(input)).toEqual(["a", "b"]);
        expect(input).toEqual({ text: "a\nb", omitEmpty: false });
    });

    it("finishes a long run of line breaks quickly", () => {
        const start = performance.now();
        expect(splitLines("\n".repeat(100_000))).toHaveLength(100_001);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
