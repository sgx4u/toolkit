import { describe, expect, it } from "vitest";
import { rankTexts } from "./rank-texts.js";

describe("rankTexts", () => {
    it("ranks a hand-computed BM25 case", () => {
        const texts = ["cat dog", "bird", "cat cat"];
        const ranked = rankTexts({ texts, query: "cat" });
        const idf = Math.log(1 + (3 - 2 + 0.5) / (2 + 0.5));
        const average = 5 / 3;
        const score = (frequency: number, length: number): number => {
            const norm = 1 - 0.75 + 0.75 * (length / average);
            return (idf * (frequency * 2.2)) / (frequency + 1.2 * norm);
        };
        expect(ranked.map((match) => match.index)).toEqual([2, 0]);
        expect(ranked[0]?.score).toBeCloseTo(score(2, 2), 10);
        expect(ranked[1]?.score).toBeCloseTo(score(1, 2), 10);
    });

    it("counts a word as often as the query has it", () => {
        const texts = ["cat cat", "dog dog dog dog"];
        const order = (query: string): number[] =>
            rankTexts({ texts, query }).map((match) => match.index);
        expect(order("cat dog")).toEqual([1, 0]);
        expect(order("cat cat dog")).toEqual([0, 1]);
    });

    it("keeps ties in input order and drops texts that do not match", () => {
        expect(
            rankTexts({
                texts: ["cat", "dog", "cat"],
                query: "cat",
            }).map((match) => match.index),
        ).toEqual([0, 2]);
        expect(rankTexts({ texts: ["cat"], query: "" })).toEqual([]);
        expect(rankTexts({ texts: [], query: "cat" })).toEqual([]);
    });

    it("folds case, keeps stop words and honours limit", () => {
        expect(
            rankTexts({
                texts: ["The Cat", "the"],
                query: "the",
            }).map((match) => match.index),
        ).toEqual([1, 0]);
        expect(
            rankTexts({
                texts: ["cat cat", "cat"],
                query: "cat",
                limit: 1,
            }),
        ).toHaveLength(1);
        expect(rankTexts({ texts: ["cat"], query: "cat", limit: 0 })).toEqual(
            [],
        );
    });

    it("reads a file name or a snake_case name as one word", () => {
        const texts = ["crash.log", "snake_case"];
        const find = (query: string): number[] =>
            rankTexts({ texts, query }).map((match) => match.index);
        expect(find("crash snake")).toEqual([]);
        expect(find("crash.log")).toEqual([0]);
        expect(find("snake_case")).toEqual([1]);
    });

    it("ignores Latin accents unless told not to", () => {
        const texts = ["Tea house", "Café menu"];
        expect(rankTexts({ texts, query: "cafe" })[0]?.index).toBe(1);
        expect(rankTexts({ texts: ["cafe"], query: "café" })).toHaveLength(1);
        expect(
            rankTexts({ texts, query: "cafe", ignoreDiacritics: false }),
        ).toEqual([]);
    });

    it("reads apostrophes, the final sigma and Korean parts as one form", () => {
        const count = (text: string, query: string): number =>
            rankTexts({ texts: [text], query }).length;
        expect(count("don\u2019t stop", "don't")).toBe(1);
        expect(count("don't stop", "don\u2019t")).toBe(1);
        expect(count("οδοσ", "ΟΔΟΣ")).toBe(1);
        expect(count("한글".normalize("NFD"), "한글")).toBe(1);
    });

    it("finds a Latin word or a number inside a script without spaces", () => {
        for (const [query, text] of [
            ["iphone", "新しいiPhoneを買う"],
            ["excel", "使用Excel表格"],
            ["3", "第3章"],
            ["abc", "ＡＢＣ"],
        ] as const) {
            expect(rankTexts({ texts: [text], query })).toHaveLength(1);
        }
    });
});

describe("rankTexts and Thai text", () => {
    it("can leave a Latin word joined to Thai text", () => {
        const texts = ["ฉันซื้อiPhoneใหม่"];
        expect(rankTexts({ texts, query: "iphone" })).toEqual([]);
    });
});

describe("rankTexts locale", () => {
    it("splits words as the segmenter of the locale does", () => {
        const texts = ["example.com"];

        expect(rankTexts({ texts, query: "com" })).toEqual([]);
        expect(
            rankTexts({ texts, query: "com", locale: "en-US-u-va-posix" }),
        ).toHaveLength(1);
    });

    it("ignores a tag that Intl refuses", () => {
        const texts = ["cat dog", "bird", "cat cat"];
        const query = "cat";

        expect(rankTexts({ texts, query, locale: "en_US" })).toEqual(
            rankTexts({ texts, query }),
        );
    });

    it("changes and drops words with mapWord", () => {
        const mapWord = (word: string) =>
            word === "the" ? "" : word.replace(/s$/, "");
        const texts = ["The dogs", "the cat"];
        expect(rankTexts({ texts, query: "The Dog", mapWord })).toEqual([
            { index: 0, score: expect.any(Number) as number },
        ]);
        expect(rankTexts({ texts, query: "the", mapWord })).toEqual([]);
    });

    it("keeps the order of texts whose words count the same in another order", () => {
        const texts = ["x y y y z z z z z z", "x x x x x x y y y z"];
        const ranked = rankTexts({ texts, query: "x y z" });
        expect(ranked.map(({ index }) => index)).toEqual([0, 1]);
    });
});
