import { describe, expect, it } from "vitest";
import * as languagePackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. A call may only return. Any throw fails,
 * except the documented `RangeError` of `detectLanguage` for a language it
 * cannot detect, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    countSyllables: "Hello",
    detectLanguage: "Hello world, this is a longer sample.",
    extractKeyPhrases: "Hello",
    extractKeywords: "Hello",
    findProfanity: "Hello",
    formatCount: { text: "apple", count: 2 },
    getDoubleMetaphone: "Hello",
    getIndefiniteArticle: "Hello",
    getMetaphone: "Hello",
    getOrdinal: 1,
    getReadabilityScore: "Hello",
    getSoundex: "Hello",
    isPlural: "Hello",
    isSingular: "Hello",
    parseNumberWords: "twenty-one",
    pluralize: "Hello",
    removeStopWords: "Hello",
    singularize: "Hello",
    soundsAlike: {
        first: "karolin",
        second: "kathrin",
        algorithm: "soundex",
    },
    spellCurrency: { amount: 1.5, currency: "USD" },
    spellNumber: 1,
    stemWord: "Hello",
};

/**
 * The arguments object of each export whose ordinary argument is bare, so the
 * optional fields are swept too.
 */
const objectArguments: Record<string, unknown> = {
    detectLanguage: { text: "Hello", languages: ["en", "fr"] },
    extractKeyPhrases: { text: "Hello", limit: 1 },
    extractKeywords: { text: "Hello", limit: 1 },
    findProfanity: {
        text: "Hello",
        extraWords: ["hello"],
        allowedWords: ["hi"],
    },
    getOrdinal: { count: 1 },
    pluralize: { text: "Hello", count: 2 },
    removeStopWords: { text: "Hello", locale: "en" },
    spellNumber: { count: 1, britishAnd: true, ordinal: true },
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

const functionNames = Object.entries(languagePackage)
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
                languagePackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            const object = objectArguments[name];
            for (const argument of [
                ...listArguments(ordinaryArguments[name]),
                ...(object === undefined ? [] : listArguments(object)),
            ]) {
                try {
                    call(argument);
                } catch (error) {
                    expect(name).toBe("detectLanguage");
                    expect(error).toBeInstanceOf(RangeError);
                }
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary, "")];
    if (typeof ordinary === "object" && ordinary !== null) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value, field)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
        variants.push({ ...ordinary, locale: awkwardLocale });
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    if (field === "locale") return [awkwardLocale, "", "xx"];
    if (field === "algorithm") return ["metaphone", "double-metaphone"];
    if (typeof value === "boolean") return [!value];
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
