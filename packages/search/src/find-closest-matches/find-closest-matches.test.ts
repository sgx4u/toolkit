import { describe, expect, it } from "vitest";
import { findClosestMatches } from "./find-closest-matches.js";

describe("findClosestMatches", () => {
    it("returns the best matches first", () => {
        const matches = findClosestMatches({
            text: "cat",
            candidates: ["car", "dog", "cab"],
            limit: 2,
        });
        expect(matches[0]?.text).toBe("car");
        expect(matches.length).toBeLessThanOrEqual(2);
        expect(findClosestMatches({ text: "cat", candidates: [] })).toEqual([]);
    });

    it("keeps earlier candidates when scores tie", () => {
        expect(
            findClosestMatches({
                text: "",
                candidates: ["car", "dog", "cot"],
                limit: 2,
            }),
        ).toEqual([
            { text: "car", index: 0, score: 0 },
            { text: "dog", index: 1, score: 0 },
        ]);
        expect(
            findClosestMatches({
                text: "👨‍👩‍👧",
                candidates: ["car", "dog", "cot"],
                limit: 2,
            }),
        ).toEqual([
            { text: "car", index: 0, score: 0 },
            { text: "dog", index: 1, score: 0 },
        ]);
        expect(
            findClosestMatches({
                text: "e\u0301",
                candidates: ["car", "dog", "cot"],
                limit: 2,
            }),
        ).toEqual([
            { text: "car", index: 0, score: 0 },
            { text: "dog", index: 1, score: 0 },
        ]);
    });

    it("skips candidates scoring below the minimum", () => {
        expect(
            findClosestMatches({
                text: "apple",
                candidates: ["zzzzz"],
                minimumScore: 0.9,
            }),
        ).toEqual([]);
    });

    it("clamps the limit", () => {
        const candidates = ["car", "dog", "cab", "cat", "cap", "can"];
        expect(
            findClosestMatches({ text: "cat", candidates, limit: 0 }),
        ).toEqual([]);
        expect(
            findClosestMatches({ text: "cat", candidates, limit: -1 }),
        ).toEqual([]);
        expect(
            findClosestMatches({ text: "cat", candidates, limit: Number.NaN }),
        ).toEqual([]);
        expect(
            findClosestMatches({ text: "cat", candidates, limit: 2.9 }).length,
        ).toBe(2);
        expect(findClosestMatches({ text: "cat", candidates })).toHaveLength(5);
    });

    it("handles CRLF and lone surrogates", () => {
        expect(
            findClosestMatches({
                text: "a\r\nb",
                candidates: ["a\r\nb"],
            })[0]?.text,
        ).toBe("a\r\nb");
        expect(
            findClosestMatches({
                text: "\uD800",
                candidates: ["\uD800"],
            })[0]?.text,
        ).toBe("\uD800");
    });

    it("does not change a frozen candidate list", () => {
        const candidates = Object.freeze(["car", "dog"]);
        const input = Object.freeze({ text: "cat", candidates });
        const matches = findClosestMatches(input);
        expect(matches[0]?.text).toBe("car");
        expect(candidates).toEqual(["car", "dog"]);
        expect(matches).not.toBe(candidates);
    });

    it("skips a candidate whose lengths multiply past 16,000,000", () => {
        expect(
            findClosestMatches({
                text: "a".repeat(4001),
                candidates: ["a".repeat(4000)],
            }),
        ).toEqual([]);
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        findClosestMatches({ text, candidates: [text, "b"] });
        expect(Date.now() - started).toBeLessThan(10_000);
    });

    it("ignores case unless told not to", () => {
        const candidates = ["recipe", "Receipt"];
        const first = (ignoreCase?: boolean): string | undefined =>
            findClosestMatches({
                text: "reciept",
                candidates,
                ...(ignoreCase !== undefined && { ignoreCase }),
            })[0]?.text;
        expect(first()).toBe("Receipt");
        expect(first(false)).toBe("recipe");
    });
});
