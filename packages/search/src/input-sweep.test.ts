import { describe, expect, it } from "vitest";
import * as searchPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return, or throw
 * a `RangeError` of its own. Every argument is frozen, so a mutation fails
 * too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, object> = {
    findClosestMatch: {
        text: "hello",
        candidates: ["hallo", "help"],
        algorithm: "dice",
        minimumScore: 0.5,
        ignoreCase: true,
    },
    findClosestMatches: {
        text: "hello",
        candidates: ["hallo", "help"],
        algorithm: "dice",
        minimumScore: 0.5,
        ignoreCase: true,
        limit: 2,
    },
    findFuzzyMatches: {
        query: "hl",
        candidates: ["hello", "help"],
        limit: 2,
        ignoreCase: true,
        ignoreDiacritics: true,
    },
    findQuote: {
        quote: "hallo",
        text: "Hello there",
        minimumSimilarity: 0.5,
    },
    matchesSearchQuery: {
        terms: [
            { text: "hello", isPhrase: false, isExcluded: false },
            {
                text: "help",
                isPhrase: false,
                isExcluded: false,
                field: "label",
            },
        ],
        text: "Hello",
        fields: { label: "help" },
    },
    fuseRankings: {
        rankings: [
            [{ id: 1 }, { id: 2 }],
            [{ id: 2 }, { id: 3 }],
        ],
        by: "id",
        constant: 60,
        weights: [2, 1],
    },
    getRankingQuality: {
        ranking: [{ id: "a" }, { id: "b" }],
        relevant: ["b"],
        by: "id",
        k: 2,
    },
    getCosineSimilarity: { first: [1, 0], second: [0, 1] },
    getFacets: {
        items: [{ name: "Hello" }],
        facets: [{ name: "name", by: "name" }],
        selected: { name: ["Hello"] },
    },
    parseSearchQuery: { text: "title:Hello", fields: ["title"] },
    rankTexts: {
        texts: ["Hello"],
        query: "Hello",
        limit: 1,
        ignoreDiacritics: true,
    },
    searchItems: {
        items: [{ name: "Hello" }],
        query: "helo",
        fields: ["name"],
        limit: 1,
        minimumScore: 0.5,
    },
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];
const awkwardLocale = "en_US";

/** The functions that also take a bare text. */
const bareStringFunctions = new Set(["parseSearchQuery"]);

const functionNames = Object.entries(searchPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        (name) => {
            const call = (
                searchPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name]!,
            )) {
                try {
                    call(argument);
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as RangeError).message).toMatch(
                        new RegExp(`^${name}: `),
                    );
                }
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: object): unknown[] {
    const variants: unknown[] = [ordinary];
    for (const [field, value] of Object.entries(ordinary)) {
        for (const awkward of listAwkwardValues(value, field)) {
            variants.push({ ...ordinary, [field]: awkward });
        }
    }
    variants.push({ ...ordinary, locale: awkwardLocale });
    if (bareStringFunctions.has(name)) variants.push(...awkwardTexts);

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    // Terms are objects, so a list of texts is not a value the type allows.
    if (field === "terms") return [[]];
    // Facets are objects too.
    if (field === "facets") return [[]];
    // A union of names, so another text is not a value the type allows.
    if (field === "algorithm") return ["jaro-winkler"];
    if (field === "weights") return [[], [0, -1], [Number.NaN, Infinity]];
    if (typeof value === "boolean") return [false];
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
