import { describe, expect, it } from "vitest";
import { getMessage } from "../index.js";

const catalogs = {
    en: { cart: { title: "Cart", count: "{n}" }, "a.b": "whole", only: "" },
    fr: { cart: { title: "" } },
    "pt-pt": { cart: { title: "Cesto" } },
};

describe("getMessage", () => {
    it("reads a null or a text in the place of a group as no message", () => {
        const catalogs = JSON.parse('{"en":{"a":null,"b":"text"},"fr":null}');

        for (const key of ["a.x", "b.0", "b.length"]) {
            expect(
                getMessage({
                    catalogs,
                    key,
                    locale: "fr",
                    fallbackLocale: "en",
                }),
            ).toBeUndefined();
        }
    });

    it("skips an untranslated message and names the locale used", () => {
        expect(
            getMessage({
                catalogs,
                key: "cart.title",
                locale: "fr-CA",
                fallbackLocale: "en",
            }),
        ).toEqual({ message: "Cart", locale: "en" });
    });

    it("matches a catalog name ignoring case", () => {
        expect(
            getMessage({ catalogs, key: "cart.title", locale: "pt-AO" }),
        ).toEqual({ message: "Cesto", locale: "pt-pt" });
    });

    it.each([
        [{ "cart.items": { title: "Items" } }],
        [{ cart: { "items.title": "Items" } }],
        [{ cart: {}, "cart.items": { title: "Items" } }],
    ])("finds a key through a name with a dot in %j", (catalog) => {
        expect(
            getMessage({
                catalogs: { en: catalog },
                key: "cart.items.title",
                locale: "en",
            }),
        ).toEqual({ message: "Items", locale: "en" });
    });

    it.each([
        ["tl", "tl", "tl"],
        ["tl", "fil", "tl"],
        ["iw", "iw", "iw"],
        ["iw-IL", "he-IL", "iw-IL"],
        ["in", "id", "in"],
        ["he", "iw", "he"],
    ])("finds the %s catalog for %s", (name, locale, found) => {
        const catalogs = { [name]: { a: "own" }, en: { a: "en" } };

        expect(
            getMessage({ catalogs, key: "a", locale, fallbackLocale: "en" }),
        ).toEqual({ message: "own", locale: found });
    });

    it("takes the catalog of the exact name before another tag", () => {
        const catalogs = { tl: { a: "old" }, fil: { a: "new" } };

        expect(getMessage({ catalogs, key: "a", locale: "fil" })).toEqual({
            message: "new",
            locale: "fil",
        });
    });

    it("still finds a catalog among very many names", () => {
        const catalogs = Object.fromEntries(
            Array.from({ length: 1100 }, (_, i) => [`en-x-n${i}`, { a: "no" }]),
        );
        catalogs.iw = { a: "own" };

        expect(getMessage({ catalogs, key: "a", locale: "he" })?.locale).toBe(
            "iw",
        );
    });

    it("does not use a private variant for its language", () => {
        const catalogs = { "en-x-pirate": { a: "Arr" } };

        expect(
            getMessage({ catalogs, key: "a", locale: "en" }),
        ).toBeUndefined();
    });

    it.each([
        ["zh-MO", ["zh-TW", "zh-HK"], "zh-HK"],
        ["zh-Hant-MO", ["zh-TW", "zh-HK"], "zh-HK"],
        ["zh-MO", ["zh-CN", "zh-TW"], "zh-TW"],
        ["zh-HK", ["zh-CN", "zh-TW"], "zh-TW"],
        ["zh", ["zh-TW", "zh-CN"], "zh-CN"],
        ["zh-SG", ["zh-TW", "zh-CN"], "zh-CN"],
        ["zh-SG", ["zh-CN", "zh"], "zh"],
        ["en", ["en-AU", "en-US"], "en-US"],
        ["de", ["de-CH", "de-AT"], "de-CH"],
        ["pt-BR", ["pt-PT"], "pt-PT"],
    ])(
        "gives %s another region of its script before the fallback locale",
        (locale, names, found) => {
            const catalogs = Object.fromEntries(
                ["fr", ...names].map((name) => [name, { a: name }]),
            );

            expect(
                getMessage({
                    catalogs,
                    key: "a",
                    locale,
                    fallbackLocale: "fr",
                }),
            ).toEqual({ message: found, locale: found });
        },
    );

    it.each([
        ["en", ["en-AU", "en-US"], "en-US"],
        ["en-GB", ["en-US", "en"], "en"],
        ["zh-MO", ["zh-CN", "zh-TW", "zh-HK"], "zh-HK"],
        ["zh-TW", ["zh-CN"], undefined],
        ["en", ["en-x-pirate"], undefined],
    ])(
        "gives the fallback %s of %j the catalog %s",
        (fallback, names, found) => {
            const catalogs = Object.fromEntries(
                names.map((name) => [name, { a: name }]),
            );
            const message = getMessage({
                catalogs: { ...catalogs, de: {} },
                key: "a",
                locale: "de",
                fallbackLocale: fallback,
            });

            expect(message?.locale).toBe(found);
        },
    );

    it.each([
        ["zh-TW", "zh-CN"],
        ["zh-CN", "zh-HK"],
        ["sr-Latn", "sr"],
        ["ca", "ca-valencia"],
    ])("does not give %s the %s catalog", (locale, name) => {
        const catalogs = { [name]: { a: "other" }, en: { a: "en" } };

        expect(
            getMessage({ catalogs, key: "a", locale, fallbackLocale: "en" }),
        ).toEqual({ message: "en", locale: "en" });
    });

    it("names itself and the argument of an invalid locale", () => {
        expect(() =>
            getMessage({
                catalogs: {},
                key: "a",
                locale: "en",
                fallbackLocale: "en_US",
            }),
        ).toThrow("getMessage: fallbackLocale must be a BCP 47");
    });

    it("throws for a catalog name that is not a language tag", () => {
        expect(() =>
            getMessage({
                catalogs: { en: { a: "x" }, pt_BR: { a: "y" } },
                key: "a",
                locale: "en",
            }),
        ).toThrow(
            'getMessage: a catalog name must be a BCP 47 language tag, received "pt_BR"',
        );
    });

    it("tries the whole key before the path", () => {
        expect(getMessage({ catalogs, key: "a.b", locale: "en" })).toEqual({
            message: "whole",
            locale: "en",
        });
    });

    it("gives empty text only when there is nothing else", () => {
        expect(
            getMessage({
                catalogs,
                key: "only",
                locale: "fr",
                fallbackLocale: "en",
            }),
        ).toEqual({ message: "", locale: "en" });
        expect(
            getMessage({ catalogs, key: "cart.title", locale: "fr" }),
        ).toEqual({ message: "", locale: "fr" });
    });

    it.each([
        "cart.none",
        "cart",
        "cart.title.x",
        "constructor",
        "cart.toString",
    ])("finds nothing for %j", (key) => {
        expect(getMessage({ catalogs, key, locale: "en" })).toBeUndefined();
    });

    it("throws for an invalid locale", () => {
        expect(() =>
            getMessage({ catalogs, key: "a", locale: "en_US" }),
        ).toThrow(RangeError);
    });
});
