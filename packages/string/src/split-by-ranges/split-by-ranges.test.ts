import { describe, expect, it } from "vitest";
import { splitByRanges } from "./split-by-ranges.js";

describe("splitByRanges", () => {
    /** Each part as its text and the ids of its ranges. */
    function split(
        text: string,
        ranges: readonly [number, number][],
        unit?: "grapheme" | "codePoint" | "codeUnit",
    ): [string, number[]][] {
        return splitByRanges({
            text,
            ranges: ranges.map(([start, end], id) => ({ start, end, id })),
            ...(unit === undefined ? {} : { unit }),
        }).map((part) => [part.text, part.ranges.map((range) => range.id)]);
    }

    it("splits around ranges and keeps the given objects", () => {
        const range = { start: 6, end: 11, type: "name" };
        const parts = splitByRanges({ text: "Hello world!", ranges: [range] });

        expect(parts).toEqual([
            { text: "Hello ", ranges: [] },
            { text: "world", ranges: [range] },
            { text: "!", ranges: [] },
        ]);
        expect(parts[1]?.ranges[0]).toBe(range);
    });

    it("cuts at every boundary of overlapping and nested ranges", () => {
        expect(
            split("abcdefgh", [
                [3, 6],
                [1, 5],
                [2, 3],
            ]),
        ).toEqual([
            ["a", []],
            ["b", [1]],
            ["c", [1, 2]],
            ["de", [0, 1]],
            ["f", [0]],
            ["gh", []],
        ]);
    });

    it("keeps touching and equal ranges apart or together", () => {
        expect(
            split("abcd", [
                [2, 4],
                [0, 2],
                [0, 2],
            ]),
        ).toEqual([
            ["ab", [1, 2]],
            ["cd", [0]],
        ]);
    });

    it("does not mutate the ranges", () => {
        const ranges = Object.freeze([
            Object.freeze({ start: 2, end: 3 }),
            Object.freeze({ start: 0, end: 1 }),
        ]);
        const parts = splitByRanges({ text: "abc", ranges });

        expect(parts.map((part) => part.text)).toEqual(["a", "b", "c"]);
    });

    it("gives [] for empty text and one part without ranges", () => {
        expect(split("", [[0, 1]])).toEqual([]);
        expect(split("", [])).toEqual([]);
        expect(split("ab", [])).toEqual([["ab", []]]);
    });

    it("reads indexes like slice and leaves out empty ranges", () => {
        expect(split("abcd", [[-2, 99]])).toEqual([
            ["ab", []],
            ["cd", [0]],
        ]);
        expect(split("abcd", [[Number.NaN, 1.9]])).toEqual([
            ["a", [0]],
            ["bcd", []],
        ]);
        expect(split("abcd", [[0, Number.POSITIVE_INFINITY]])).toEqual([
            ["abcd", [0]],
        ]);
        expect(
            split("abcd", [
                [2, 2],
                [3, 1],
                [9, 12],
                [0, Number.NaN],
            ]),
        ).toEqual([["abcd", []]]);
    });

    it("widens a range that cuts a grapheme", () => {
        expect(split("hi 👨‍👩‍👧!", [[4, 5]])).toEqual([
            ["hi ", []],
            ["👨‍👩‍👧", [0]],
            ["!", []],
        ]);
        expect(split("cafe\u0301s", [[4, 5]])).toEqual([
            ["caf", []],
            ["e\u0301", [0]],
            ["s", []],
        ]);
        expect(split("a😀b", [[0, 2]])).toEqual([
            ["a😀", [0]],
            ["b", []],
        ]);
        expect(split("a😀b", [[2, 2]])).toEqual([["a😀b", []]]);
    });

    it("lets two ranges share a widened grapheme", () => {
        expect(
            split("a😀b", [
                [0, 2],
                [2, 4],
            ]),
        ).toEqual([
            ["a", [0]],
            ["😀", [0, 1]],
            ["b", [1]],
        ]);
    });

    it("may cut between a carriage return and a line feed", () => {
        expect(split("a\r\nb", [[2, 3]])).toEqual([
            ["a\r", []],
            ["\n", [0]],
            ["b", []],
        ]);
        expect(split("é\r\n", [[1, 2]])).toEqual([
            ["é", []],
            ["\r", [0]],
            ["\n", []],
        ]);
        expect(split("a\r\nb", [[1, 2]], "grapheme")).toEqual([
            ["a", []],
            ["\r\n", [0]],
            ["b", []],
        ]);
    });

    it("counts code points and graphemes", () => {
        expect(split("😀 ok", [[2, 4]], "codePoint")).toEqual([
            ["😀 ", []],
            ["ok", [0]],
        ]);
        expect(split("👨‍👩‍👧 ok", [[0, 1]], "codePoint")).toEqual([
            ["👨‍👩‍👧", [0]],
            [" ok", []],
        ]);
        expect(split("👨‍👩‍👧 ok", [[-2, 4]], "grapheme")).toEqual([
            ["👨‍👩‍👧 ", []],
            ["ok", [0]],
        ]);
    });

    it("splits text in other scripts", () => {
        const text = "नमस्ते दुनिया";
        const start = text.indexOf("दुनिया");

        expect(split(text, [[start, text.length]])).toEqual([
            ["नमस्ते ", []],
            ["दुनिया", [0]],
        ]);
    });

    it("stays fast with many ranges", () => {
        const text = "ab😀 ".repeat(20_000);
        const ranges = Array.from({ length: 20_000 }, (_, index) => ({
            start: index * 5,
            end: index * 5 + 3,
        }));
        const started = performance.now();
        const parts = splitByRanges({ text, ranges });

        expect(performance.now() - started).toBeLessThan(2000);
        expect(parts).toHaveLength(40_000);
        expect(parts.map((part) => part.text).join("")).toBe(text);
    });
});
