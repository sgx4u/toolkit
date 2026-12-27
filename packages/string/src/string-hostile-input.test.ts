import { describe, expect, it } from "vitest";
import * as stringTopic from "./topics/string.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
    `a${"\u0301\u0323".repeat(hostileLength / 2)}`,
    // Runs that an address scan could read again from every `www.`.
    ...[
        ")_www.a.com/",
        "=_www.a.com/",
        ",_www.",
        "a\u{1f600}_www.",
        "_www.=_/-,",
        ",www.http://|]-_",
        "*_a@b.co\n",
        // Addresses joined by text that is no part of them.
        "www.a.com中",
        "www.a.com\u{1f389}",
        "www.a.com\u00b7",
        "www.a.co中",
        "www.a.io\u200d",
        "_www.a.com中_",
    ].map((unit) => unit.repeat(Math.ceil(hostileLength / unit.length))),
];

const functionNames = Object.entries(stringTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        async (name) => {
            const call = (
                stringTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                await readResult(call(argumentFor(name, text)));
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});

/** Runs the body of a stream, which the call alone does not. */
async function readResult(result: unknown): Promise<void> {
    if (typeof result !== "object" || result === null) return;
    if (!(Symbol.asyncIterator in result)) return;
    const values = (result as AsyncIterable<unknown>)[Symbol.asyncIterator]();
    while (!(await values.next()).done);
}

/** Builds a typed argument that carries `text` for `name`. */
function argumentFor(name: string, text: string): unknown {
    if (name === "formatTextTable") return { rows: [[text]] };
    if (
        name === "getLongestCommonPrefix" ||
        name === "getLongestCommonSuffix"
    ) {
        return [text, text];
    }
    if (name === "convertCase") return { text, case: "camel" };
    if (name === "formatSprintf") return { template: text, values: ["x"] };
    if (name === "interpolate") return { template: text, values: {} };
    if (name === "splitByRanges") {
        const ranges = Array.from({ length: 10_000 }, (_, index) => ({
            start: index * 10,
            end: index * 10 + 5,
        }));
        return { text, ranges };
    }
    if (name === "getFormattedCaret") {
        return { text, caret: text.length - 1, formatted: text };
    }
    if (name === "getMatchExcerpt") return { text, query: ["a", "("] };
    if (name === "formatWithPattern") return { text, pattern: text };
    if (name === "wrapText") return { text, maximumWidth: 8 };
    if (name === "truncate") return { text, maximumLength: 8 };
    if (name === "truncateToBytes") return { text, maximumBytes: 8 };
    if (name === "truncateToDisplayWidth") return { text, maximumWidth: 8 };
    if (name === "pad" || name === "padStart" || name === "padEnd") {
        return { text, maximumLength: 8 };
    }
    if (
        name === "take" ||
        name === "takeLast" ||
        name === "drop" ||
        name === "dropLast"
    ) {
        return { text, count: 2 };
    }
    if (name === "atString") return { text, index: 1 };
    if (name === "getTextPosition") return { text, index: text.length };
    if (name === "insertString") return { text, index: 1, insertion: "x" };
    if (name === "replaceRange") {
        return { text, start: 1, end: 2, replacement: "x" };
    }
    if (name === "sliceString") return { text, start: 1, end: 8 };
    if (name === "getNgrams") return { text, size: 2 };
    if (name === "splitByLength") return { text, length: 8 };
    if (name === "isEqualText") return { first: text, second: text };
    if (
        name === "includes" ||
        name === "startsWith" ||
        name === "endsWith" ||
        name === "indexOfMatch" ||
        name === "lastIndexOfMatch" ||
        name === "countOccurrences"
    ) {
        return { text, search: "a" };
    }
    if (name === "includesAll" || name === "includesAny") {
        return { text, searches: ["a"] };
    }
    if (name === "highlightMatches") return { text, query: "a" };
    if (name === "splitByMatches") return { text, query: "a" };
    if (name === "replaceAllOccurrences") {
        return { text, pattern: "a", replacement: "b" };
    }
    if (name === "replaceMany") {
        return { text, replacements: { a: "b" } };
    }
    if (name === "getUniqueName") return { name: text, taken: [text] };
    if (name === "getSubstringBetween") {
        return { text, start: "a", end: "b" };
    }
    if (
        name === "getSubstringAfter" ||
        name === "getSubstringAfterLast" ||
        name === "getSubstringBefore" ||
        name === "getSubstringBeforeLast" ||
        name === "splitOnce"
    ) {
        return { text, separator: "a" };
    }
    if (name === "ensurePrefix" || name === "removePrefix") {
        return { text, prefix: "a" };
    }
    if (name === "ensureSuffix" || name === "removeSuffix") {
        return { text, suffix: "a" };
    }
    if (
        name === "getLevenshteinDistance" ||
        name === "getDamerauLevenshteinDistance" ||
        name === "getHammingDistance" ||
        name === "getLongestCommonSubsequence" ||
        name === "getLongestCommonSubstring" ||
        name === "getSimilarity"
    ) {
        return { first: text, second: text };
    }

    return text;
}
