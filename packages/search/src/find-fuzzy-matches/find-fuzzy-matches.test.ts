import { describe, expect, it } from "vitest";
import { findFuzzyMatches } from "./find-fuzzy-matches.js";

describe("findFuzzyMatches", () => {
    it("compares a Korean syllable whole", () => {
        for (const query of ["\u314E", "\uD558"]) {
            expect(
                findFuzzyMatches({ query, candidates: ["\uD55C\uAE00"] }),
            ).toEqual([]);
        }
    });

    it("ranks a command-palette query and returns ranges", () => {
        const matches = findFuzzyMatches({
            query: "gco",
            candidates: ["git checkout", "grep", "git commit"],
        });
        expect(matches.map((match) => match.text)).toContain("git checkout");
        expect(matches[0]?.ranges.length).toBeGreaterThan(0);
        expect(matches.every((match) => match.score > 0)).toBe(true);
    });

    it("skips a candidate that cannot hold the query", () => {
        expect(
            findFuzzyMatches({ query: "zz", candidates: ["git checkout"] }),
        ).toEqual([]);
    });

    it("matches every candidate for an empty query", () => {
        expect(findFuzzyMatches({ query: "", candidates: ["a", "b"] })).toEqual(
            [
                { text: "a", index: 0, score: 0, ranges: [] },
                { text: "b", index: 1, score: 0, ranges: [] },
            ],
        );
    });

    it("does not start a word after a digit", () => {
        const [inside, atStart] = ["a5b", "a-b"].map(
            (text) => findFuzzyMatches({ query: "b", candidates: [text] })[0]!,
        );
        expect(atStart!.score - inside!.score).toBe(10);
    });

    it("starts a word at a capital after a small letter only", () => {
        expect(
            findFuzzyMatches({ query: "b", candidates: ["XB", "xB"] }).map(
                (match) => match.text,
            ),
        ).toEqual(["xB", "XB"]);
    });

    it("ignores case and Latin diacritics by default", () => {
        const matches = findFuzzyMatches({
            query: "cafe",
            candidates: ["Café"],
        });
        expect(matches).toHaveLength(1);
        expect(matches[0]?.text).toBe("Café");
    });

    it("honours limit and keeps an earlier candidate on a tie", () => {
        const matches = findFuzzyMatches({
            query: "a",
            candidates: ["a", "a"],
            limit: 1,
        });
        expect(matches).toHaveLength(1);
        expect(matches[0]?.index).toBe(0);
    });

    it("prefers a consecutive camelCase alignment", () => {
        const matches = findFuzzyMatches({
            query: "fb",
            candidates: ["FooBar", "fab"],
        });
        expect(matches[0]?.text).toBe("FooBar");
    });

    it("ranks 10,000 short candidates quickly", () => {
        const candidates = Array.from(
            { length: 10_000 },
            (_, index) => `command ${index} checkout`,
        );
        findFuzzyMatches({ query: "cco", candidates, limit: 5 });
        const started = Date.now();
        const matches = findFuzzyMatches({
            query: "cco",
            candidates,
            limit: 5,
        });
        expect(Date.now() - started).toBeLessThan(10_000);
        expect(matches.length).toBeGreaterThan(0);
    });

    it("only returns candidates that contain the query in order", () => {
        const candidates = ["alpha", "alpine", "beta", "al"];
        const matches = findFuzzyMatches({ query: "alp", candidates });
        for (const match of matches) {
            expect(containsInOrder("alp", match.text.toLowerCase())).toBe(true);
        }
        expect(matches.map((match) => match.text).sort()).toEqual(
            candidates.filter((text) => containsInOrder("alp", text)).sort(),
        );
    });

    it("highlights the word starts, not the first letters that fit", () => {
        const [match] = findFuzzyMatches({
            query: "fb",
            candidates: ["my fabric, the FooBar"],
        });
        expect(match?.ranges).toEqual([
            { start: 15, end: 16 },
            { start: 18, end: 19 },
        ]);
    });

    it("gives code-unit ranges around an emoji", () => {
        const [match] = findFuzzyMatches({
            query: "éa",
            candidates: ["👨‍👩‍👧 e\u0301a"],
        });
        expect(match?.ranges).toEqual([{ start: 9, end: 12 }]);
    });

    it("scores every alignment and keeps the best one", () => {
        const texts = [
            "abaab",
            "a-b aBab",
            "bbaAbB",
            "aab_ab",
            "éaB ab",
            "xaxxxxxxxxxxb ab",
        ];
        for (const text of texts) {
            for (const query of ["ab", "aab", "ba", "a", "abab"]) {
                const [match] = findFuzzyMatches({
                    query,
                    candidates: [text],
                });
                const best = bruteBestScore(query, text);
                expect([text, query, match?.score]).toEqual([
                    text,
                    query,
                    best,
                ]);
            }
        }
    });

    it("takes the best places up to 1,000,000 compared pairs", () => {
        const countRanges = (length: number): number | undefined =>
            findFuzzyMatches({
                query: "ab",
                candidates: [`a${"x".repeat(length - 3)}ab`],
            })[0]?.ranges.length;

        expect(countRanges(500_000)).toBe(1);
        expect(countRanges(500_001)).toBe(2);
    });

    it("falls back to the first places for a very long candidate", () => {
        const text = "ab".repeat(1_000);
        const [match] = findFuzzyMatches({
            query: "ab".repeat(600),
            candidates: [text],
        });
        expect(match?.ranges).toEqual([{ start: 0, end: 1_200 }]);
    });
});

/** Whether `query` appears in order in `text`. */
function containsInOrder(query: string, text: string): boolean {
    let index = 0;
    for (const character of text) {
        if (character === query.charAt(index)) index += 1;
        if (index === query.length) return true;
    }
    return query.length === 0;
}

/** The best score over every way to place `query` in `text`. */
function bruteBestScore(query: string, text: string): number | undefined {
    const folded = text.toLowerCase().replace("é", "e");
    let best: number | undefined;
    const place = (
        queryIndex: number,
        from: number,
        score: number,
        last: number,
    ): void => {
        if (queryIndex === query.length) {
            const total =
                score +
                Math.max(0, 24 - text.length) +
                (query.length === text.length ? 20 : 0);
            if (best === undefined || total > best) best = total;
            return;
        }
        for (let position = from; position < text.length; position += 1) {
            if (folded[position] !== query[queryIndex]) continue;

            const before = text[position - 1];
            const startsWord = before !== undefined && /[ _-]/u.test(before);
            const startsCapital =
                before !== undefined &&
                /[a-zé]/u.test(before) &&
                /[A-Z]/u.test(text.charAt(position));
            let bonus = 16;
            if (position === 0) bonus = 28;
            else if (startsWord || startsCapital) bonus = 26;
            const gap = position - last - 1;
            if (queryIndex === 0) bonus -= Math.min(position, 8);
            else bonus += gap === 0 ? 8 : -gap;
            place(queryIndex + 1, position + 1, score + bonus, position);
        }
    };
    place(0, 0, 0, -1);

    return best;
}

describe("findFuzzyMatches in other scripts", () => {
    it("reads a final sigma as a sigma and Korean parts as syllables", () => {
        const matched = (query: string, text: string): number =>
            findFuzzyMatches({ query, candidates: [text] }).length;
        expect(matched("ΟΔΟΣ", "οδος Αθηνάς")).toBe(1);
        expect(matched("한글", "한글".normalize("NFD"))).toBe(1);
        expect(matched("한글".normalize("NFD"), "한글")).toBe(1);
    });

    it("starts a word where a script without spaces meets another", () => {
        const matches = findFuzzyMatches({
            query: "p",
            candidates: ["ああxp", "ああpx"],
        });

        expect(matches.map((match) => match.text)).toEqual([
            "ああpx",
            "ああxp",
        ]);
        expect(matches[0]?.score).toBeGreaterThan(matches[1]!.score + 5);
    });

    it.each(["\u2019", "\u2018", "\u02BC"])(
        "reads the apostrophe %s as a straight one",
        (apostrophe) => {
            const curly = `don${apostrophe}t`;
            for (const [query, text] of [
                [curly, "don't"],
                ["don't", curly],
            ] as const) {
                expect(
                    findFuzzyMatches({ query, candidates: [text] })[0]?.ranges,
                ).toEqual([{ start: 0, end: 5 }]);
            }
        },
    );

    it("reads full-width letters as ordinary ones", () => {
        expect(
            findFuzzyMatches({ query: "abc", candidates: ["ＡＢＣ"] })[0]
                ?.ranges,
        ).toEqual([{ start: 0, end: 3 }]);
    });
});

describe("findFuzzyMatches options and two-letter characters", () => {
    const found = (options: Parameters<typeof findFuzzyMatches>[0]): string[] =>
        findFuzzyMatches(options).map((match) => match.text);

    it("compares case when ignoreCase is false", () => {
        const candidates = ["Git", "git"];

        expect(found({ query: "G", candidates, ignoreCase: false })).toEqual([
            "Git",
        ]);
        expect(
            found({
                query: "é",
                candidates: ["É", "é"],
                ignoreCase: false,
                ignoreDiacritics: false,
            }),
        ).toEqual(["é"]);
    });

    it("starts a word at the first of the two letters only", () => {
        expect(found({ query: "e", candidates: ["xe", "æ"] })).toEqual([
            "xe",
            "æ",
        ]);
    });

    it("compares accents when ignoreDiacritics is false", () => {
        const candidates = ["Cafe", "Café", "Groß"];

        expect(
            found({ query: "é", candidates, ignoreDiacritics: false }),
        ).toEqual(["Café"]);
        expect(
            found({ query: "ss", candidates, ignoreDiacritics: false }),
        ).toEqual([]);
    });

    it("gives one range for a two-letter character and its neighbour", () => {
        expect(
            findFuzzyMatches({ query: "se", candidates: ["ße"] })[0]?.ranges,
        ).toEqual([{ start: 0, end: 2 }]);
    });

    it("highlights the whole character for one of its two letters", () => {
        expect(
            findFuzzyMatches({ query: "aße", candidates: ["Straße"] })[0]
                ?.ranges,
        ).toEqual([{ start: 3, end: 6 }]);
        expect(
            findFuzzyMatches({ query: "os", candidates: ["Groß"] })[0]?.ranges,
        ).toEqual([{ start: 2, end: 4 }]);
    });
});

describe("findFuzzyMatches with vowel signs", () => {
    const readRanges = (query: string, text: string) =>
        findFuzzyMatches({ query, candidates: [text] })[0]?.ranges;

    it("finds a consonant typed before its vowel sign", () => {
        expect(readRanges("क", "किताब")).toEqual([{ start: 0, end: 2 }]);
        expect(readRanges("कत", "किताब")).toEqual([{ start: 0, end: 4 }]);
        expect(readRanges("कि", "किताब")).toEqual([{ start: 0, end: 2 }]);
        expect(readRanges("ก", "กิน")).toEqual([{ start: 0, end: 2 }]);
        expect(readRanges("क", "क्षमा")?.[0]?.start).toBe(0);
        expect(readRanges("क्", "क्षमा")?.[0]?.start).toBe(0);
    });

    it("keeps a typed vowel sign with its consonant", () => {
        expect(readRanges("कि", "कमि")).toBeUndefined();
        expect(readRanges("का", "कि")).toBeUndefined();
    });

    it("does not read a part of an emoji or a Latin letter so", () => {
        expect(readRanges("👨", "👨‍👩‍👧")).toBeUndefined();
        expect(readRanges("👍", "👍🏽")).toBeUndefined();
        expect(readRanges("q", "q\u0308")).toEqual([{ start: 0, end: 2 }]);
        expect(
            findFuzzyMatches({
                query: "q",
                candidates: ["q\u0308"],
                ignoreDiacritics: false,
            }),
        ).toEqual([]);
    });

    it("ranks the text as typed above one with a vowel sign", () => {
        const matches = findFuzzyMatches({
            query: "क",
            candidates: ["कि", "क"],
        });

        expect(matches.map((match) => match.text)).toEqual(["क", "कि"]);
    });
});
