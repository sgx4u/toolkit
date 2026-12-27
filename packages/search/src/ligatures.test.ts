import { describe, expect, it } from "vitest";
import {
    findClosestMatch,
    findFuzzyMatches,
    findQuote,
    matchesSearchQuery,
    parseSearchQuery,
    rankTexts,
    searchItems,
} from "./index.js";

/** Text copied from a PDF often holds two or three letters as one character. */
describe("ligatures", () => {
    it.each([
        ["financial", "ﬁnancial", 8],
        ["flow", "ﬂow", 3],
        ["office", "oﬃce", 4],
        ["baffle", "baﬄe", 4],
        ["staff", "staﬀ", 4],
        ["stand", "ﬆand", 4],
    ])("finds %s in %s", (query, word, length) => {
        const text = `the ${word} report`;
        const ranges = [{ start: 4, end: 4 + length }];

        expect(findQuote({ quote: query, text })).toEqual({
            ...ranges[0],
            similarity: 1,
        });
        expect(findQuote({ quote: word, text: query })?.similarity).toBe(1);
        const [found] = searchItems({ items: [text], query, fields: [String] });
        expect(found?.matches[0]?.ranges).toEqual(ranges);
        expect(
            findFuzzyMatches({ query, candidates: [word] })[0]?.ranges,
        ).toEqual([{ start: 0, end: length }]);
        expect(
            matchesSearchQuery({ terms: parseSearchQuery(query), text }),
        ).toBe(true);
        expect(rankTexts({ texts: [text], query })).toHaveLength(1);
        expect(
            findClosestMatch({ text: query, candidates: [word] })?.score,
        ).toBe(1);
    });

    it("does not end a quote inside one", () => {
        expect(findQuote({ quote: "of", text: "oﬃce" })).toBeUndefined();
        expect(
            findQuote({
                quote: "the financial raport",
                text: "See the ﬁnancial report.",
                minimumSimilarity: 0.9,
            }),
        ).toEqual({ start: 4, end: 23, similarity: 0.95 });
    });
});
