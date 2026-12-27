import { describe, expect, it } from "vitest";
import * as i18nTopic from "./topics/i18n.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * awkward text in every place its types allow text. A call may only return or
 * throw a `RangeError`, `parseMessage` may only return, and every argument is
 * frozen so a mutation fails too.
 *
 * A new export needs one entry in `calls`; the first test fails until it has
 * one.
 */

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "constructor",
    "{__proto__}",
    "{constructor, plural, other {#}}",
    "<constructor></constructor>",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
    "{",
    "}",
    "<a",
    "</a>",
    "'",
    "#",
    "a.b.c",
    "en_US",
];

/** One call of each export with a text put where the types allow one. */
const calls: Record<string, (text: string) => unknown> = {
    parseMessage: (text) => i18nTopic.parseMessage(text),
    formatMessage: (text) =>
        i18nTopic.formatMessage({
            message: text,
            locale: "en",
            values: Object.freeze({ name: text }),
        }),
    formatMessageParts: (text) =>
        i18nTopic.formatMessageParts({
            message: "Hi {name}",
            locale: text,
            values: Object.freeze({ name: text }),
            timeZone: text,
        }),
    getLocaleFallbacks: (text) => i18nTopic.getLocaleFallbacks(text),
    getMessage: (text) =>
        i18nTopic.getMessage({
            catalogs: Object.freeze({ en: Object.freeze({ a: text }) }),
            key: text,
            locale: "en",
        }),
    createTranslator: (text) => {
        const translator = i18nTopic.createTranslator({
            catalogs: Object.freeze({
                en: Object.freeze({ a: text, [text]: "{a}" }),
            }),
            locale: "en",
        });
        translator.has(text);
        translator.translate("a");
        translator.translate(text, { a: text });
        return translator.translateParts(text);
    },
    checkTranslations: (text) =>
        i18nTopic.checkTranslations({
            sourceLocale: "en",
            catalogs: Object.freeze({
                en: Object.freeze({ a: text, b: "{n}" }),
                fr: Object.freeze({ a: "{n}", b: text, [text]: text }),
            }),
        }),
    pseudolocalize: (text) => i18nTopic.pseudolocalize(text),
};

/** The arguments that name a locale, a catalog or a time zone. */
const places: [place: string, call: (text: string) => unknown][] = [
    [
        "formatMessage locale",
        (text) => i18nTopic.formatMessage({ message: "Hi", locale: text }),
    ],
    [
        "getMessage locale",
        (text) =>
            i18nTopic.getMessage({ catalogs: {}, key: "a", locale: text }),
    ],
    [
        "getMessage fallbackLocale and catalog name",
        (text) =>
            i18nTopic.getMessage({
                catalogs: Object.freeze({ [text]: Object.freeze({ a: "x" }) }),
                key: "a",
                locale: "fr",
                fallbackLocale: text,
            }),
    ],
    [
        "createTranslator locale",
        (text) => i18nTopic.createTranslator({ catalogs: {}, locale: text }),
    ],
    [
        "createTranslator fallbackLocale",
        (text) =>
            i18nTopic.createTranslator({
                catalogs: {},
                locale: "en",
                fallbackLocale: text,
            }),
    ],
    [
        "createTranslator timeZone",
        (text) =>
            i18nTopic.createTranslator({
                catalogs: {},
                locale: "en",
                timeZone: text,
            }),
    ],
    [
        "checkTranslations sourceLocale and catalog name",
        (text) =>
            i18nTopic.checkTranslations({
                sourceLocale: text,
                catalogs: Object.freeze({ [text]: Object.freeze({ a: "x" }) }),
            }),
    ],
];

describe("input sweep", () => {
    it.each(places)("%s returns or says why not", (_, call) => {
        for (const text of ["en", ...awkwardTexts]) {
            try {
                call(text);
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
            }
        }
    });

    it("has one call for every export", () => {
        expect(Object.keys(calls).sort()).toEqual(
            Object.keys(i18nTopic).sort(),
        );
    });

    it.each(Object.keys(calls))("%s returns or says why not", (name) => {
        for (const text of ["Hi {name}", ...awkwardTexts]) {
            try {
                calls[name]!(text);
            } catch (error) {
                expect(name).not.toBe("parseMessage");
                expect(error).toBeInstanceOf(RangeError);
            }
        }
    });
});
