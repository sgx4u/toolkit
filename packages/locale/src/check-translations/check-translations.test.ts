import { describe, expect, it } from "vitest";
import { checkTranslations } from "../index.js";

/** The issues of one German message against one English message. */
function compare(source: string, translation: string): [string, string][] {
    return checkTranslations({
        sourceLocale: "en",
        catalogs: { en: { a: source }, de: { a: translation } },
    }).map(({ type, detail }) => [type, detail]);
}

describe("checkTranslations", () => {
    it("finds an argument that an apostrophe has quoted", () => {
        expect(
            checkTranslations({
                sourceLocale: "en",
                catalogs: {
                    en: { by: "By {name}" },
                    fr: { by: "D'{name}" },
                },
            }),
        ).toEqual([
            {
                type: "missing-argument",
                locale: "fr",
                key: "by",
                detail: "name",
            },
        ]);
    });

    it("asks for the plural categories of a language, in order", () => {
        const message = "{n, plural, one {# f} other {# f}}";

        expect(
            checkTranslations({
                sourceLocale: "en",
                catalogs: { en: { f: message }, pl: { f: message } },
            }),
        ).toEqual(
            ["few", "many"].map((detail) => ({
                type: "missing-plural-category",
                locale: "pl",
                key: "f",
                detail,
            })),
        );
    });

    it("accepts =n, offsets and French without many", () => {
        const message = "{n, plural, =0 {none} =1 {a} one {b} other {c}}";

        expect(
            checkTranslations({
                sourceLocale: "en",
                catalogs: {
                    en: { a: "{n, plural, =1 {a} other {b}}" },
                    fr: { a: message },
                },
            }),
        ).toEqual([]);
        expect(
            compare(
                "{n, plural, offset:1 =0 {x} =1 {y} one {z} other {w}}",
                "{n, plural, offset:1 =0 {x} =1 {y} one {z} other {w}}",
            ),
        ).toEqual([]);
    });

    it("collects names over all branches", () => {
        expect(
            compare(
                "{n, plural, one {# file} other {# files}}",
                "{n, plural, one {eine Datei} other {{n} Dateien}}",
            ),
        ).toEqual([]);
    });

    it.each([
        [
            "{a}",
            "{b}",
            [
                ["missing-argument", "a"],
                ["extra-argument", "b"],
            ],
        ],
        ["{a, number}", "{a, date}", [["argument-type", "a"]]],
        ["{a, number}", "{a}", []],
        ["{a}", "{a, select, x {1} other {2}}", []],
        [
            "<b>x</b>",
            "<i>x</i>",
            [
                ["missing-tag", "b"],
                ["extra-tag", "i"],
            ],
        ],
        [
            "{g, select, female {a} other {b}}",
            "{g, select, weiblich {a} other {b}}",
            [["unknown-select-key", "weiblich"]],
        ],
        [
            "<b>x</b> {g, select, female {a} male {b} other {c}}",
            "<b>x</b> {g, select, female {a} other {c}}",
            [],
        ],
        ["{a}", "{a} <i>x</i> <i>y</i>", [["extra-tag", "i"]]],
        [
            "{g, select, x {a} other {b}}",
            "{g, select, y {a} other {b}} {g, select, y {a} other {b}}",
            [["unknown-select-key", "y"]],
        ],
        [
            "{n, plural, one {x} other {x}}",
            "{n, plural, one {x} lots {y} other {x}}",
            [["unknown-plural-category", "lots"]],
        ],
        ["{n}", "{n", [["invalid-message", "The argument is not closed."]]],
        ["{n", "{x}", []],
        ["a", "", [["missing-key", ""]]],
    ])("compares %j with %j", (source, translation, expected) => {
        // The source message is checked on its own, in the first locale.
        const issues = compare(source, translation).slice(
            source === "{n" ? 1 : 0,
        );

        expect(issues).toEqual(expected);
    });

    it("checks the source for validity and plurals", () => {
        expect(
            checkTranslations({
                sourceLocale: "en",
                catalogs: {
                    en: { a: "{n", b: "{n, plural, other {x}}" },
                },
            }),
        ).toEqual([
            {
                type: "invalid-message",
                locale: "en",
                key: "a",
                detail: "The argument is not closed.",
            },
            {
                type: "missing-plural-category",
                locale: "en",
                key: "b",
                detail: "one",
            },
        ]);
    });

    it("asks for a translation of a blank source message only", () => {
        expect(compare("", "")).toEqual([["missing-key", ""]]);
        expect(compare("", "a")).toEqual([]);
    });

    it("reads the message that getMessage finds for a dotted key", () => {
        expect(
            checkTranslations({
                sourceLocale: "en",
                catalogs: {
                    en: { "cart.items": { title: "{n}" } },
                    // The path through the shorter name wins.
                    fr: {
                        cart: { items: { title: "{n}" } },
                        "cart.items": { title: "{m}" },
                    },
                },
            }),
        ).toEqual([]);
    });

    it("counts a null in a catalog file as no message", () => {
        const catalogs = JSON.parse(
            '{"en":{"a":"x","b":null},"fr":{"a":null,"b":"y"},"de":null}',
        );

        expect(
            checkTranslations({ sourceLocale: "en", catalogs }).map(
                ({ type, locale, key }) => `${type} ${locale} ${key}`,
            ),
        ).toEqual(["missing-key fr a", "extra-key fr b", "missing-key de a"]);
    });

    it("orders by locale, source key and then extra keys", () => {
        const issues = checkTranslations({
            sourceLocale: "en",
            catalogs: {
                de: { extra: "x", nest: { b: "" } },
                en: { nest: { a: "a", b: "b" } },
                fr: { "nest.a": "a", nest: { a: "{x}", b: "b" } },
            },
        });

        expect(
            issues.map(({ locale, key, type }) => `${locale} ${key} ${type}`),
        ).toEqual([
            "de nest.a missing-key",
            "de nest.b missing-key",
            "de extra extra-key",
        ]);
    });

    it("throws for a source or a catalog name it cannot use", () => {
        expect(() =>
            checkTranslations({ sourceLocale: "en", catalogs: {} }),
        ).toThrow(/^checkTranslations: sourceLocale must be/);
        expect(() =>
            checkTranslations({
                sourceLocale: "en",
                catalogs: { en: {}, en_US: {} },
            }),
        ).toThrow(RangeError);
    });
});
