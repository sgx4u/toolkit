import { describe, expect, it } from "vitest";
import { extractKeyPhrases } from "./extract-key-phrases.js";

/** The phrases of `text`, best first. */
function listPhrases(text: string, locale?: string): string[] {
    const input = locale === undefined ? { text } : { text, locale };

    return extractKeyPhrases(input).map(({ phrase }) => phrase);
}

describe("extractKeyPhrases", () => {
    it("ranks repeated and long phrases first", () => {
        expect(
            extractKeyPhrases("Machine learning is fun. Machine learning!"),
        ).toEqual([
            { phrase: "Machine learning", score: 8 },
            { phrase: "fun", score: 1 },
        ]);
    });

    it("counts a singular and a plural as one in English", () => {
        expect(
            extractKeyPhrases({ text: "red apples and a red apple", limit: 1 }),
        ).toEqual([{ phrase: "red apples", score: 8 }]);
    });

    it("keeps the order of first appearance for equal scores", () => {
        expect(listPhrases("cat fox. red red. red cat cat")).toEqual([
            "red cat cat",
            "cat fox",
            "red red",
        ]);
    });

    it("splits on punctuation and line breaks", () => {
        expect(
            listPhrases("battery life, screen quality\ncustomer support"),
        ).toEqual(["battery life", "screen quality", "customer support"]);
        expect(listPhrases("battery life - screen")).toEqual([
            "battery life",
            "screen",
        ]);
    });

    it("keeps a hyphenated word whole and drops bare numbers", () => {
        expect(listPhrases("A state-of-the-art camera in 2024.")).toEqual([
            "state-of-the-art camera",
        ]);
        expect(listPhrases("an in-depth review")).toEqual(["in-depth review"]);
        expect(listPhrases("iPhone 15 and 100")).toEqual(["iPhone 15"]);
    });

    it("follows the stop words of the locale", () => {
        expect(listPhrases("la qualité de l'eau potable", "fr")).toEqual([
            "eau potable",
            "qualité",
        ]);
        expect(listPhrases("big cats, the end", "xx")).toEqual([
            "big cats",
            "the end",
        ]);
    });

    it("drops an elided article before a hyphenated word", () => {
        expect(
            listPhrases("J'aime l'après-midi. Après-midi libre.", "fr"),
        ).toEqual(["Après-midi libre", "après-midi", "aime"]);
    });

    it("gives [] when there is no phrase or the limit is 0", () => {
        expect(extractKeyPhrases("")).toEqual([]);
        expect(extractKeyPhrases("the and of 12 !")).toEqual([]);
        expect(extractKeyPhrases({ text: "cat", limit: 0 })).toEqual([]);
    });

    it("finishes a long input quickly", () => {
        const started = performance.now();
        extractKeyPhrases("machine learning model, ".repeat(5000));
        extractKeyPhrases("cat ".repeat(20_000));
        expect(performance.now() - started).toBeLessThan(3000);
    });

    it("counts both accent forms and both apostrophes as one", () => {
        const text = `baker’s café, baker's ${"café".normalize("NFD")}`;

        expect(extractKeyPhrases(text)).toEqual([
            { phrase: "baker’s café", score: 8 },
        ]);
    });

    it("pairs İ with i in Turkish", () => {
        expect(
            extractKeyPhrases({ text: "İZMİR, izmir", locale: "tr" }),
        ).toEqual([{ phrase: "İZMİR", score: 2 }]);
    });
});

describe("extractKeyPhrases spacing", () => {
    it("reads a run of spaces or tabs inside a phrase as one space", () => {
        expect(extractKeyPhrases("machine  learning\tmodels")[0]?.phrase).toBe(
            "machine learning models",
        );
    });
});
