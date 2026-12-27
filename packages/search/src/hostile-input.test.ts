import { describe, expect, it } from "vitest";
import * as searchPackage from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells that apart from a
 * linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 5000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
    // One letter with many marks, which take turns in the order they sort.
    `e${"\u0316\u0301".repeat(hostileLength / 2)}`,
    // Many different words.
    Array.from({ length: 20_000 }, (_, index) =>
        index.toString(36).padStart(4, "w"),
    ).join(" "),
];

const functionNames = Object.entries(searchPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                searchPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                expect(() => call(argumentFor(name, text))).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});

/** Builds a typed argument that carries `text` for `name`. */
function argumentFor(name: string, text: string): unknown {
    if (name === "rankTexts") return { texts: [text], query: "a" };
    if (name === "findClosestMatch" || name === "findClosestMatches") {
        return { text, candidates: ["aa", "bb"] };
    }
    if (name === "findFuzzyMatches") {
        return { query: "a", candidates: [text] };
    }
    if (name === "findQuote") {
        // The longest quote that is looked for approximately.
        return { quote: "a b ".repeat(500), text, minimumSimilarity: 0 };
    }
    if (name === "matchesSearchQuery") {
        const term = { text, isPhrase: true, isExcluded: false };

        return { terms: [term], text };
    }
    if (name === "searchItems") {
        return { items: [text], query: text, fields: [String] };
    }
    if (name === "fuseRankings") {
        const ranking = text.split("").map((unit, index) => `${unit}${index}`);

        return { rankings: [ranking, ranking], by: (entry: string) => entry };
    }
    if (name === "getRankingQuality") {
        const ranking = text.split("").map((unit, index) => `${unit}${index}`);

        return { ranking, relevant: ranking, k: ranking.length };
    }
    if (name === "getFacets") {
        const items = text.split("");

        return {
            items,
            facets: [
                { name: "unit", by: (item: string) => item },
                { name: "whole", by: () => [text] },
                { name: "place", by: (item: string) => [item, text] },
            ],
            selected: { unit: items, whole: [text] },
        };
    }
    if (name === "getCosineSimilarity") {
        const vector = Array.from(text, (_, index) => index);

        return { first: vector, second: vector };
    }

    return text;
}
