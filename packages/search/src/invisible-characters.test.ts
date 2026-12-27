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

/**
 * The functions that compare text must agree: the same query and text give a
 * match in each, with the same highlight.
 */

/** What each function says about one query and one text. */
function compare(
    query: string,
    text: string,
): Record<string, boolean | { start: number; end: number }[]> {
    const found = findQuote({ quote: query, text });

    return {
        searchItems:
            searchItems({ items: [text], query, fields: [String] })[0]
                ?.matches[0]?.ranges ?? [],
        findFuzzyMatches:
            findFuzzyMatches({ query, candidates: [text] })[0]?.ranges ?? [],
        findQuote:
            found === undefined ? [] : [{ start: found.start, end: found.end }],
        matchesSearchQuery: matchesSearchQuery({
            terms: parseSearchQuery(query),
            text,
        }),
        rankTexts: rankTexts({ texts: [text], query }).length === 1,
    };
}

/** The result of `compare` when every function finds `start` to `end`. */
function foundAt(start: number, end: number): ReturnType<typeof compare> {
    const ranges = [{ start, end }];

    return {
        searchItems: ranges,
        findFuzzyMatches: ranges,
        findQuote: ranges,
        matchesSearchQuery: true,
        rankTexts: true,
    };
}

const invisibles = [
    ["a soft hyphen", "\u00AD"],
    ["a zero-width non-joiner", "\u200C"],
    ["a zero-width joiner", "\u200D"],
    ["a word joiner", "\u2060"],
    ["a zero-width no-break space", "\uFEFF"],
] as const;

describe("invisible characters", () => {
    it.each(invisibles)("are part of a word: %s", (_, invisible) => {
        const written = `ex${invisible}ample`;

        expect(compare("example", written)).toEqual(foundAt(0, 8));
        expect(compare(written, "example")).toEqual(foundAt(0, 7));
        expect(compare("example", `An ${written} here`)).toEqual(
            foundAt(3, 11),
        );
        for (const [text, candidate] of [
            ["example", written],
            [written, "example"],
        ] as const) {
            expect(
                findClosestMatch({ text, candidates: [candidate] })?.score,
            ).toBe(1);
        }
    });

    it.each([
        ["donauschiff", "Donau\u00ADschiff", 12],
        ["cooperate", "co\u00ADoperate", 10],
        ["میروم", "می\u200Cروم", 6],
    ])("finds %s in a text copied with one", (query, text, end) => {
        expect(compare(query, text)).toEqual(foundAt(0, end));
    });

    it("leaves one after the match out of the highlight", () => {
        const text = "ex\u200Cample";

        expect(
            searchItems({ items: [text], query: "ex", fields: [String] })[0]
                ?.matches[0]?.ranges,
        ).toEqual([{ start: 0, end: 2 }]);
        expect(
            findFuzzyMatches({ query: "ex", candidates: [text] })[0]?.ranges,
        ).toEqual([{ start: 0, end: 2 }]);
    });

    it("separates words at a zero-width space", () => {
        const text = "foo\u200Bbar";

        expect(compare("bar", text)).toEqual(foundAt(4, 7));
        expect(compare("foo", text)).toEqual(foundAt(0, 3));
        expect(findQuote({ quote: "foo bar", text })).toEqual({
            start: 0,
            end: 7,
            similarity: 1,
        });
        expect(compare("foobar", text)).toMatchObject({
            searchItems: [],
            findQuote: [],
            matchesSearchQuery: false,
            rankTexts: false,
        });
    });

    it("keeps a joiner inside an emoji", () => {
        const family = "👨\u200D👩\u200D👧";

        expect(findQuote({ quote: "👨👩👧", text: family })).toBeUndefined();
        expect(findQuote({ quote: family, text: family })).toEqual({
            start: 0,
            end: family.length,
            similarity: 1,
        });
        expect(findFuzzyMatches({ query: "👨", candidates: [family] })).toEqual(
            [],
        );
        expect(
            findClosestMatch({ text: "👨👩👧", candidates: [family] })?.score,
        ).toBeLessThan(1);
    });
});

describe("Latin letters written as two plain ones", () => {
    it.each([
        ["gross", "Groß", 4],
        ["strasse", "Straße", 6],
        ["oeuvre", "Œuvre", 5],
        ["thor", "Þor", 3],
        ["aesir", "Æsir", 4],
        ["größe", "Größe", 5],
    ])("finds %s in %s", (query, text, end) => {
        const ranges = [{ start: 0, end }];

        expect(compare(query, text)).toMatchObject({
            searchItems: ranges,
            findFuzzyMatches: ranges,
            matchesSearchQuery: true,
            rankTexts: true,
        });
    });

    it.each([
        ["gross", "Größe", 4],
        ["stras", "Straße", 5],
    ])("finds the start %s of %s", (query, text, end) => {
        const ranges = [{ start: 0, end }];

        expect(compare(query, text)).toMatchObject({
            searchItems: ranges,
            findFuzzyMatches: ranges,
        });
    });
});
