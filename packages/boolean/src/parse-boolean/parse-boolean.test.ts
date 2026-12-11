import fc from "fast-check";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
    formatBoolean,
    getBooleanWords,
    isParseableBoolean,
    listBooleanLocales,
    parseBoolean,
} from "../index.js";

const truthyTokens = ["true", "t", "yes", "y", "on", "1", "enable", "enabled"];
const falsyTokens = [
    "false",
    "f",
    "no",
    "n",
    "off",
    "0",
    "disable",
    "disabled",
];

describe("recognized values", () => {
    it.each(truthyTokens)(
        "accepts %s in any case and with surrounding space",
        (token) => {
            expect(parseBoolean(token)).toBe(true);
            expect(parseBoolean(token.toUpperCase())).toBe(true);
            expect(parseBoolean(`  ${token}  `)).toBe(true);
        },
    );

    it.each(falsyTokens)(
        "accepts %s in any case and with surrounding space",
        (token) => {
            expect(parseBoolean(token)).toBe(false);
            expect(parseBoolean(token.toUpperCase())).toBe(false);
            expect(parseBoolean(`\t${token}\n`)).toBe(false);
        },
    );

    it("accepts primitive booleans and the numbers 0 and 1", () => {
        expect(parseBoolean(true)).toBe(true);
        expect(parseBoolean(false)).toBe(false);
        expect(parseBoolean(0)).toBe(false);
        expect(parseBoolean(-0)).toBe(false);
        expect(parseBoolean(1)).toBe(true);
        expect(parseBoolean(1.0)).toBe(true);
    });
});

describe("unrecognized values", () => {
    it("returns undefined for values that are not tokens", () => {
        const rejected: readonly unknown[] = [
            null,
            undefined,
            "",
            "   ",
            "maybe",
            "2",
            "1.0",
            "00",
            "+1",
            "0x1",
            Number.NaN,
            2,
            -1,
            Number.POSITIVE_INFINITY,
            new Boolean(true),
            new Boolean(false),
            {},
            [],
            { yes: true },
            ["true"],
        ];
        for (const value of rejected) {
            expect(parseBoolean(value)).toBeUndefined();
        }
    });

    it("returns fallback when one is provided", () => {
        expect(parseBoolean({ value: "maybe", fallback: false })).toBe(false);
        expect(parseBoolean({ value: "maybe", fallback: true })).toBe(true);
        expect(parseBoolean({ value: "yes", fallback: false })).toBe(true);
        expectTypeOf(
            parseBoolean({ value: "maybe", fallback: false }),
        ).toEqualTypeOf<boolean>();
        expectTypeOf(parseBoolean("yes")).toEqualTypeOf<boolean | undefined>();
    });
});

describe("options", () => {
    it("can turn trim and case folding off", () => {
        expect(parseBoolean({ value: "  yes  ", trim: false })).toBeUndefined();
        expect(
            parseBoolean({
                value: " yes ",
                trim: false,
                truthyWords: [" yes "],
            }),
        ).toBe(true);
        expect(
            parseBoolean({ value: "YES", caseSensitive: true }),
        ).toBeUndefined();
        expect(parseBoolean({ value: "yes", caseSensitive: true })).toBe(true);
        expect(
            parseBoolean({ value: " Yes ", caseSensitive: true, trim: true }),
        ).toBeUndefined();
    });

    it("extends and replaces word lists", () => {
        expect(parseBoolean({ value: "oui", truthyWords: ["oui"] })).toBe(true);
        expect(parseBoolean({ value: "yes", truthyWords: ["oui"] })).toBe(true);
        expect(
            parseBoolean({
                value: "yes",
                wordListMode: "replace",
                truthyWords: ["oui"],
            }),
        ).toBeUndefined();
        expect(
            parseBoolean({
                value: "oui",
                wordListMode: "replace",
                truthyWords: ["oui"],
            }),
        ).toBe(true);
        expect(
            parseBoolean({
                value: true,
                wordListMode: "replace",
                truthyWords: [],
                falsyWords: [],
            }),
        ).toBe(true);
        expect(parseBoolean({ value: 0, wordListMode: "replace" })).toBe(false);
        expect(parseBoolean({ value: 1, wordListMode: "replace" })).toBe(true);
        expect(
            parseBoolean({
                value: "true",
                wordListMode: "replace",
                falsyWords: ["true"],
            }),
        ).toBe(false);
        expect(
            parseBoolean({
                value: true,
                wordListMode: "replace",
                falsyWords: ["true"],
            }),
        ).toBe(true);
    });

    it("does not mutate a custom word list", () => {
        const truthyWords = ["custom"];
        parseBoolean({ value: "custom", truthyWords });
        expect(truthyWords).toEqual(["custom"]);
    });

    it("skips empty words and deduplicates one side", () => {
        expect(
            parseBoolean({
                value: "",
                truthyWords: ["  ", "yes"],
            }),
        ).toBeUndefined();
        expect(
            parseBoolean({
                value: "yes",
                truthyWords: ["yes", "YES"],
            }),
        ).toBe(true);
    });

    it("throws when truthy and falsy words overlap", () => {
        expect(() =>
            parseBoolean({ value: "yes", truthyWords: ["no"] }),
        ).toThrow(RangeError);
        expect(() =>
            parseBoolean({ value: "yes", truthyWords: ["no"] }),
        ).toThrow(
            'parseBoolean: expected "truthyWords" not to contain a falsy word, but received "no".',
        );
        expect(() =>
            parseBoolean({ value: "yes", locale: "ro", falsyWords: ["DA"] }),
        ).toThrow(
            'parseBoolean: expected "falsyWords" not to contain a truthy word, but received "DA".',
        );
        expect(() =>
            parseBoolean({
                value: "a",
                truthyWords: ["A"],
                falsyWords: ["a"],
            }),
        ).toThrow(
            'parseBoolean: expected "falsyWords" not to contain a truthy word, but received "a".',
        );
        expect(() =>
            parseBoolean({
                value: "no",
                caseSensitive: true,
                truthyWords: ["NO"],
            }),
        ).not.toThrow();
        expect(
            parseBoolean({
                value: "NO",
                caseSensitive: true,
                truthyWords: ["NO"],
            }),
        ).toBe(true);
        expect(() =>
            parseBoolean({
                value: "maybe",
                wordListMode: "replace",
                truthyWords: ["maybe"],
                falsyWords: ["Maybe"],
            }),
        ).toThrow(
            'parseBoolean: expected "falsyWords" not to contain a truthy word, but received "Maybe".',
        );
        expect(() =>
            parseBoolean({
                value: "hayır",
                locale: "tr",
                truthyWords: ["HAYIR"],
            }),
        ).toThrow(RangeError);
    });

    it("throws when a custom word folds onto an English token of the other side", () => {
        // Turkish rules lowercase `DISABLED` to `dısabled`, but the English fold
        // still reads it as `disabled`, which would win at match time.
        for (const locale of ["tr", "az-Latn"]) {
            expect(() =>
                parseBoolean({
                    value: "DISABLED",
                    locale,
                    truthyWords: ["DISABLED"],
                }),
            ).toThrow(
                'parseBoolean: expected "truthyWords" not to contain a falsy word, but received "DISABLED".',
            );
        }
        // `dısabled` first: the two words share the Turkish fold, so a
        // duplicate skip must not hide the clash of the second.
        expect(() =>
            parseBoolean({
                value: "x",
                locale: "tr",
                trim: false,
                truthyWords: ["dısabled", "DISABLED"],
            }),
        ).toThrow(
            'parseBoolean: expected "truthyWords" not to contain a falsy word, but received "DISABLED".',
        );
        expect(() =>
            isParseableBoolean({
                value: "x",
                locale: "tr",
                falsyWords: [" ENABLE "],
            }),
        ).toThrow(
            'isParseableBoolean: expected "falsyWords" not to contain a truthy word, but received " ENABLE ".',
        );
        expect(
            parseBoolean({
                value: "DISABLED",
                locale: "tr",
                wordListMode: "replace",
                truthyWords: ["DISABLED"],
            }),
        ).toBe(true);
        expect(
            parseBoolean({ value: "İYİ", locale: "tr", truthyWords: ["iyi"] }),
        ).toBe(true);
    });

    it("builds every locale's word lists under every case and trim setting", () => {
        for (const locale of listBooleanLocales()) {
            for (const caseSensitive of [false, true]) {
                for (const trim of [false, true]) {
                    expect(() =>
                        parseBoolean({
                            value: "x",
                            locale,
                            caseSensitive,
                            trim,
                        }),
                    ).not.toThrow();
                }
            }
        }
    });

    it("throws when an option has the wrong type", () => {
        const rejected: readonly unknown[] = [
            { value: "yes", lenient: 1 },
            { value: "yes", lenient: 1n },
            { value: "yes", lenient: Symbol("yes") },
            { value: "yes", lenient: () => true },
            { value: "yes", lenient: null },
            { value: "yes", lenient: {} },
            { value: "yes", lenient: [] },
            { value: "yes", locale: 1 },
            { value: "yes", locale: null },
            { value: "yes", wordListMode: "merge" },
            { value: "yes", wordListMode: true },
            { value: "yes", caseSensitive: "no" },
            { value: "yes", trim: "yes" },
            { value: "yes", truthyWords: "yes" },
            { value: "yes", falsyWords: { 0: "no" } },
            { value: "yes", truthyWords: ["yes", 1] },
            { value: "yes", truthyWords: [undefined] },
            { value: "yes", fallback: "false" },
        ];
        for (const input of rejected) {
            expect(() => parseBoolean(input as never)).toThrow(TypeError);
        }
    });
});

describe("locales", () => {
    it("reads the language subtag and the curated yes/no words", () => {
        expect(parseBoolean({ value: "हाँ", locale: "hi" })).toBe(true);
        expect(parseBoolean({ value: "हां", locale: "hi-IN" })).toBe(true);
        expect(parseBoolean({ value: "जी", locale: "hi" })).toBe(true);
        expect(parseBoolean({ value: "नहीं", locale: "hi" })).toBe(false);
        expect(parseBoolean({ value: "ना", locale: "hi" })).toBe(false);
        expect(parseBoolean({ value: "হ্যাঁ", locale: "bn" })).toBe(true);
        expect(parseBoolean({ value: "না", locale: "bn" })).toBe(false);
        expect(parseBoolean({ value: "ja", locale: "de" })).toBe(true);
        expect(parseBoolean({ value: "JA", locale: "de" })).toBe(true);
        expect(parseBoolean({ value: "nein", locale: "de" })).toBe(false);
        expect(parseBoolean({ value: "sí", locale: "es" })).toBe(true);
        expect(parseBoolean({ value: "si", locale: "es" })).toBe(true);
        expect(parseBoolean({ value: "SÍ", locale: "es" })).toBe(true);
        expect(parseBoolean({ value: "no", locale: "es" })).toBe(false);
        expect(parseBoolean({ value: "oui", locale: "fr" })).toBe(true);
        expect(parseBoolean({ value: "OUI", locale: "fr-CA" })).toBe(true);
        expect(parseBoolean({ value: "non", locale: "fr" })).toBe(false);
        expect(parseBoolean({ value: "はい", locale: "ja" })).toBe(true);
        expect(parseBoolean({ value: "いいえ", locale: "ja" })).toBe(false);
        expect(parseBoolean({ value: "نعم", locale: "ar" })).toBe(true);
        expect(parseBoolean({ value: "لا", locale: "ar" })).toBe(false);
        expect(parseBoolean({ value: "是", locale: "zh-Hans" })).toBe(true);
        expect(parseBoolean({ value: "对", locale: "zh" })).toBe(true);
        expect(parseBoolean({ value: "對", locale: "zh" })).toBe(true);
        expect(parseBoolean({ value: "否", locale: "zh" })).toBe(false);
        expect(parseBoolean({ value: "不是", locale: "zh" })).toBe(false);
    });

    it("folds Turkish I when the locale is Turkish", () => {
        expect(parseBoolean({ value: "evet", locale: "tr" })).toBe(true);
        expect(parseBoolean({ value: "hayır", locale: "tr" })).toBe(false);
        expect(parseBoolean({ value: "hayir", locale: "tr" })).toBe(false);
        expect(parseBoolean({ value: "HAYIR", locale: "tr" })).toBe(false);
        expect(parseBoolean({ value: "HAYIR", locale: "en" })).toBeUndefined();
    });

    it("keeps English tokens when the language is unknown", () => {
        expect(parseBoolean({ value: "oui", locale: "xx" })).toBeUndefined();
        expect(parseBoolean({ value: "yes", locale: "xx" })).toBe(true);
        expect(parseBoolean({ value: "yes", locale: "" })).toBe(true);
        expect(parseBoolean({ value: "maybe", locale: "" })).toBeUndefined();
        expect(parseBoolean({ value: "oui", locale: "fr_FR" })).toBeUndefined();
        expect(parseBoolean({ value: "yes", locale: "en_US" })).toBe(true);
    });

    it("reads Norwegian Bokmål from the no tag", () => {
        expect(parseBoolean({ value: "ja", locale: "no" })).toBe(true);
        expect(parseBoolean({ value: "nei", locale: "no-NO" })).toBe(false);
        expect(parseBoolean({ value: "nei", locale: "nb" })).toBe(false);
    });

    it("matches a spelling that differs only by canonical composition", () => {
        expect(
            parseBoolean({ value: "sí".normalize("NFD"), locale: "es" }),
        ).toBe(true);
        expect(
            parseBoolean({
                value: "sí".normalize("NFD"),
                locale: "es",
                caseSensitive: true,
            }),
        ).toBe(true);
        expect(
            isParseableBoolean({ value: "não".normalize("NFD"), locale: "pt" }),
        ).toBe(true);
        expect(
            parseBoolean({ value: "không".normalize("NFD"), locale: "vi" }),
        ).toBe(false);
        expect(
            parseBoolean({ value: "네".normalize("NFD"), locale: "ko" }),
        ).toBe(true);
        expect(parseBoolean({ value: "si\u0301", truthyWords: ["sí"] })).toBe(
            true,
        );
        expect(() =>
            parseBoolean({
                value: "x",
                truthyWords: ["si\u0301"],
                falsyWords: ["sí"],
            }),
        ).toThrow(RangeError);
    });

    it("accepts the Turkish uppercase of an English token", () => {
        const disabled = formatBoolean({
            value: false,
            style: "enabled-disabled",
            locale: "tr",
            capitalization: "upper",
        });
        expect(parseBoolean(disabled)).toBe(false);
        expect(parseBoolean({ value: disabled, locale: "tr" })).toBe(false);
        expect(parseBoolean("DI\u0307SABLED")).toBe(false);
        expect(parseBoolean({ value: "DISABLED", locale: "tr" })).toBe(false);
        expect(
            parseBoolean(
                formatBoolean({
                    value: false,
                    style: "enabled-disabled",
                    locale: "az",
                    capitalization: "upper",
                }),
            ),
        ).toBe(false);
    });

    it("accepts Greek όχι after uppercase drops the tonos", () => {
        expect(parseBoolean({ value: "όχι", locale: "el" })).toBe(false);
        expect(parseBoolean({ value: "οχι", locale: "el" })).toBe(false);
        expect(parseBoolean({ value: "ΟΧΙ", locale: "el" })).toBe(false);
        expect(getBooleanWords({ locale: "el" }).falsy).toContain("οχι");
        expect(
            parseBoolean({
                value: formatBoolean({
                    value: false,
                    style: "yes-no",
                    locale: "el",
                    capitalization: "upper",
                }),
                locale: "el",
            }),
        ).toBe(false);
        expect(
            parseBoolean({
                value: formatBoolean({
                    value: false,
                    style: "yes-no",
                    locale: "el",
                    capitalization: "sentence",
                }),
                locale: "el",
            }),
        ).toBe(false);
    });
});

describe("lenient", () => {
    it("accepts one keyboard typo of yes or no", () => {
        expect(parseBoolean({ value: "yss", lenient: true })).toBe(true);
        expect(parseBoolean({ value: "YSS", lenient: true })).toBe(true);
        expect(parseBoolean({ value: "mo", lenient: true })).toBe(false);
        expect(
            parseBoolean({
                value: "yes",
                lenient: true,
                wordListMode: "replace",
            }),
        ).toBe(true);
    });

    it("rejects typos that are not a single neighboring edit of yes or no", () => {
        expect(parseBoolean({ value: "yss", lenient: false })).toBeUndefined();
        expect(parseBoolean({ value: "tue", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "maybe", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yep", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yeah", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yess", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "ye", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yse", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yres", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "sey", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yx", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "abc", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yqes", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "y3s", lenient: true })).toBeUndefined();
        expect(
            parseBoolean({ value: "YSS", lenient: true, caseSensitive: true }),
        ).toBeUndefined();
        expect(
            parseBoolean({ value: "ouu", locale: "fr", lenient: true }),
        ).toBeUndefined();
        expect(parseBoolean({ value: "on", lenient: true })).toBe(true);
    });

    it("rejects a letter that does not share an edge or a corner", () => {
        expect(parseBoolean({ value: "jes", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yfs", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yeq", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yec", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "go", lenient: true })).toBeUndefined();
        expect(parseBoolean({ value: "yrs", lenient: true })).toBe(true);
        expect(parseBoolean({ value: "ues", lenient: true })).toBe(true);
    });
});

describe("round trip", () => {
    it("parses every formatted style back to the same boolean", () => {
        const styles = [
            "true-false",
            "yes-no",
            "on-off",
            "enabled-disabled",
            "y-n",
            "t-f",
            "1-0",
        ] as const;
        fc.assert(
            fc.property(
                fc.boolean(),
                fc.constantFrom(...styles),
                (value, style) => {
                    const formatted = formatBoolean({ value, style });
                    return parseBoolean(formatted) === value;
                },
            ),
            { numRuns: 20, seed: 20_261_130 },
        );
    });

    it("parses formatted words for every locale, style, and capitalization", () => {
        const styles = [
            "true-false",
            "yes-no",
            "on-off",
            "enabled-disabled",
            "y-n",
            "t-f",
            "1-0",
        ] as const;
        const capitalizations = ["lower", "sentence", "upper"] as const;

        for (const locale of listBooleanLocales()) {
            for (const style of styles) {
                for (const capitalization of capitalizations) {
                    for (const value of [true, false]) {
                        const formatted = formatBoolean({
                            value,
                            style,
                            locale,
                            capitalization,
                        });
                        expect(
                            parseBoolean({ value: formatted, locale }),
                            `${locale} ${style} ${capitalization} ${String(value)} ${formatted}`,
                        ).toBe(value);
                    }
                }
            }
        }
    });

    it("parses every locale yes/no word back when the same locale is set", () => {
        for (const locale of listBooleanLocales()) {
            fc.assert(
                fc.property(fc.boolean(), (value) => {
                    const formatted = formatBoolean({
                        value,
                        style: "yes-no",
                        locale,
                    });
                    return parseBoolean({ value: formatted, locale }) === value;
                }),
                { numRuns: 8, seed: 20_261_130 },
            );
        }
    });
});
