import { describe, expect, expectTypeOf, it } from "vitest";
import { createTranslator } from "../index.js";
import type { MessageKeyType, TranslationProblemType } from "../index.js";

const english = {
    hi: "Hi {name}",
    cart: { title: "Cart", files: "{n, plural, one {# file} other {# files}}" },
    terms: "Read <a>this</a>.",
    blank: "",
};

/** A French translator that keeps its issues. */
function translator(french: Record<string, string>) {
    const issues: TranslationProblemType[] = [];
    return {
        issues,
        ...createTranslator<MessageKeyType<typeof english>>({
            catalogs: { en: english, fr: french },
            locale: "fr",
            fallbackLocale: "en",
            onIssue: (issue) => issues.push(issue),
        }),
    };
}

describe("createTranslator", () => {
    it("translates, falls back and reports a broken message", () => {
        const { translate, issues, locale } = translator({
            hi: "Salut {name",
        });

        expect(locale).toBe("fr");
        expect(translate("hi", { name: "Ada" })).toBe("Hi Ada");
        expect(issues).toEqual([
            {
                type: "invalid-message",
                key: "hi",
                locale: "fr",
                reason: "The argument is not closed.",
            },
        ]);
    });

    it("formats each message with the locale it came from", () => {
        const { translate } = translator({});

        expect(translate("cart.files", { n: 0 })).toBe("0 files");
    });

    it.each([
        // The region of the user, when the message is in their language.
        ["en-IN", "en", "12,34,567 on 23/01/2026"],
        ["en-GB", "en", "1,234,567 on 23/01/2026"],
        ["en-IN", "en-US", "12,34,567 on 23/01/2026"],
        // Without a region of the user, that of the catalog.
        ["en", "en-IN", "12,34,567 on 23/01/2026"],
        // Another language or script keeps the locale of the catalog.
        ["de-DE", "en", "1,234,567 on 01/23/2026"],
        ["en-IN", "de", "1.234.567 on 23.01.2026"],
        ["zh-HK", "zh-CN", "1,234,567 on 2026/01/23"],
    ])("formats for %s from the catalog %s", (locale, name, text) => {
        const { translate, translateParts } = createTranslator({
            catalogs: {
                [name]: { due: "{n, number} on {d, date, ::yMMdd}" },
            },
            locale,
            fallbackLocale: name,
            timeZone: "UTC",
        });
        const values = { n: 1_234_567, d: Date.UTC(2026, 0, 23) };

        expect(translate("due", values)).toBe(text);
        expect(translateParts("due", values)).toEqual([text]);
    });

    it("reports a value that does not fit and gives the key", () => {
        const { translate, translateParts, issues } = translator({});

        expect(translate("hi")).toBe("hi");
        expect(translateParts("hi")).toEqual(["hi"]);
        expect(issues.map(({ type, locale }) => [type, locale])).toEqual([
            ["format-error", "en"],
            ["format-error", "en"],
        ]);
        expect(issues[0]!.reason).toContain("values.name");
    });

    it("reports a key that no catalog has", () => {
        const { translate, has, issues } = translator({});

        expect(translate("bye" as "hi")).toBe("bye");
        expect(has("bye" as "hi")).toBe(false);
        expect(has("cart.title")).toBe(true);
        expect(issues).toMatchObject([{ type: "missing-key", locale: "fr" }]);
    });

    it("gives empty text for a message that is empty everywhere", () => {
        const { translate, translateParts, issues } = translator({});

        expect(translate("blank")).toBe("");
        expect(translateParts("blank")).toEqual([]);
        expect(issues).toEqual([]);
    });

    it("keeps what a tag handler returns", () => {
        const { translate, translateParts } = translator({});

        expect(translate("terms", {}, { a: (text) => `[${text}]` })).toBe(
            "Read [this].",
        );
        expect(
            translateParts("terms", {}, { a: () => ({ link: true }) }),
        ).toEqual(["Read ", { link: true }, "."]);
    });

    it("lets the errors of the caller through", () => {
        const { translate, issues } = translator({});
        const failure = new Error("mine");

        expect(() =>
            translate(
                "terms",
                {},
                {
                    a: () => {
                        throw failure;
                    },
                },
            ),
        ).toThrow(failure);
        expect(issues).toEqual([]);

        const strict = createTranslator({
            catalogs: {},
            locale: "en",
            onIssue: () => {
                throw failure;
            },
        });
        expect(() => strict.translate("a")).toThrow(failure);
    });

    it("works without onIssue", () => {
        const { translate } = createTranslator({
            catalogs: { en: { a: "{" } },
            locale: "en",
        });

        expect(translate("a")).toBe("a");
        expect(translate("a")).toBe("a");
    });

    it("throws at creation for a bad locale or time zone", () => {
        const catalogs = {};

        expect(() => createTranslator({ catalogs, locale: "en_US" })).toThrow(
            RangeError,
        );
        expect(() =>
            createTranslator({
                catalogs,
                locale: "en",
                fallbackLocale: "?",
            }),
        ).toThrow(RangeError);
        expect(() =>
            createTranslator({ catalogs, locale: "en", timeZone: "Nowhere" }),
        ).toThrow(/^createTranslator: timeZone/);
        expect(() =>
            createTranslator({ catalogs: { pt_BR: {} }, locale: "en" }),
        ).toThrow(
            'createTranslator: a catalog name must be a BCP 47 language tag, received "pt_BR"',
        );
    });

    it("lists the dotted keys of a catalog as a type", () => {
        expectTypeOf<MessageKeyType<typeof english>>().toEqualTypeOf<
            "hi" | "cart.title" | "cart.files" | "terms" | "blank"
        >();
        expectTypeOf<
            MessageKeyType<Record<string, string>>
        >().toEqualTypeOf<string>();
    });
});
