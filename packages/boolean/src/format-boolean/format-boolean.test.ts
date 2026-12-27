import { describe, expect, it } from "vitest";
import { listBooleanLocales } from "../list-boolean-locales/list-boolean-locales.js";
import { parseBoolean } from "../parse-boolean/parse-boolean.js";
import { formatBoolean } from "./format-boolean.js";
import type { BooleanFormatStyleType } from "./format-boolean.type.js";

describe("formatBoolean", () => {
    it("reads the language of a locale in any letter case", () => {
        expect(
            formatBoolean({ value: true, style: "yes-no", locale: "FR" }),
        ).toBe("oui");
        expect(
            formatBoolean({ value: false, style: "yes-no", locale: "Fr-ca" }),
        ).toBe("non");
    });

    it("writes a bare boolean with every default", () => {
        expect(formatBoolean(true)).toBe("true");
        expect(formatBoolean(false)).toBe("false");
    });

    it("writes the object form with every default", () => {
        expect(formatBoolean({ value: true })).toBe("true");
        expect(formatBoolean({ value: false })).toBe("false");
    });

    it.each<[BooleanFormatStyleType, string, string]>([
        ["true-false", "true", "false"],
        ["yes-no", "yes", "no"],
        ["on-off", "on", "off"],
        ["enabled-disabled", "enabled", "disabled"],
        ["y-n", "y", "n"],
        ["t-f", "t", "f"],
        ["1-0", "1", "0"],
    ])("writes the %s style", (style, truthyWord, falsyWord) => {
        expect(formatBoolean({ value: true, style })).toBe(truthyWord);
        expect(formatBoolean({ value: false, style })).toBe(falsyWord);
    });

    it("writes the main word of a known language with yes-no", () => {
        const style = "yes-no";

        expect(formatBoolean({ value: true, style, locale: "fr" })).toBe("oui");
        expect(formatBoolean({ value: false, style, locale: "fr" })).toBe(
            "non",
        );
        expect(formatBoolean({ value: true, style, locale: "hi-IN" })).toBe(
            "हाँ",
        );
        expect(formatBoolean({ value: false, style, locale: "hi-IN" })).toBe(
            "नहीं",
        );
    });

    it("writes English for an unknown language or no locale", () => {
        const style = "yes-no";

        expect(formatBoolean({ value: true, style, locale: "xx" })).toBe("yes");
        expect(formatBoolean({ value: false, style, locale: "xx" })).toBe("no");
        expect(formatBoolean({ value: true, style })).toBe("yes");
    });

    it("takes null as no locale", () => {
        const locale = new URLSearchParams("").get("lang");

        expect(formatBoolean({ value: true, style: "yes-no", locale })).toBe(
            "yes",
        );
    });

    it("keeps the accent of the upper-cased Greek word, and both forms are read", () => {
        const locale = "el";

        expect(
            formatBoolean({
                value: false,
                style: "yes-no",
                locale,
                capitalization: "upper",
            }),
        ).toBe("ΌΧΙ");
        expect(parseBoolean({ value: "ΌΧΙ", locale })).toBe(false);
        expect(parseBoolean({ value: "ΟΧΙ", locale })).toBe(false);
    });

    it("ignores the locale for a style other than yes-no", () => {
        expect(
            formatBoolean({ value: true, style: "on-off", locale: "fr" }),
        ).toBe("on");
        expect(
            formatBoolean({ value: false, style: "y-n", locale: "hi" }),
        ).toBe("n");
    });

    it("keeps the word as stored with lower capitalization", () => {
        expect(
            formatBoolean({
                value: true,
                style: "yes-no",
                capitalization: "lower",
            }),
        ).toBe("yes");
    });

    it("upper-cases the first character with sentence capitalization", () => {
        expect(
            formatBoolean({
                value: false,
                style: "enabled-disabled",
                capitalization: "sentence",
            }),
        ).toBe("Disabled");
        expect(
            formatBoolean({
                value: true,
                style: "yes-no",
                locale: "fr",
                capitalization: "sentence",
            }),
        ).toBe("Oui");
    });

    it("upper-cases the whole word with upper capitalization", () => {
        expect(
            formatBoolean({
                value: true,
                style: "enabled-disabled",
                capitalization: "upper",
            }),
        ).toBe("ENABLED");
        expect(
            formatBoolean({
                value: false,
                style: "yes-no",
                locale: "fr",
                capitalization: "upper",
            }),
        ).toBe("NON");
    });

    it("leaves 1 and 0 unchanged in every capitalization", () => {
        for (const capitalization of ["lower", "sentence", "upper"] as const) {
            expect(
                formatBoolean({ value: true, style: "1-0", capitalization }),
            ).toBe("1");
            expect(
                formatBoolean({ value: false, style: "1-0", capitalization }),
            ).toBe("0");
        }
    });

    it("leaves a script without letter case unchanged", () => {
        for (const capitalization of ["sentence", "upper"] as const) {
            expect(
                formatBoolean({
                    value: true,
                    style: "yes-no",
                    locale: "hi",
                    capitalization,
                }),
            ).toBe("हाँ");
        }
    });

    it.each(listBooleanLocales())(
        "writes a word of %s that parseBoolean reads back",
        (locale) => {
            for (const capitalization of [
                "lower",
                "sentence",
                "upper",
            ] as const) {
                for (const value of [true, false]) {
                    const word = formatBoolean({
                        value,
                        style: "yes-no",
                        locale,
                        capitalization,
                    });

                    expect(parseBoolean({ value: word, locale }), word).toBe(
                        value,
                    );
                }
            }
        },
    );

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            value: true,
            style: "yes-no",
            locale: "fr",
            capitalization: "upper",
        } as const);

        expect(formatBoolean(input)).toBe("OUI");
        expect(input).toEqual({
            value: true,
            style: "yes-no",
            locale: "fr",
            capitalization: "upper",
        });
    });
});
