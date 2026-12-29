import { describe, expect, it } from "vitest";
import {
    checkTranslations,
    createTranslator,
    formatMessage,
    getMessage,
    parseMessage,
    pseudolocalize,
} from "./index.js";
import type { MessageCatalogType } from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

/** Short pieces that are repeated up to the hostile length. */
const pieces = [
    "{",
    "}",
    "<",
    "'",
    "#",
    "'{",
    "''",
    "'{'",
    "<a",
    "<a>",
    "</a>",
    "<a/>",
    "{a}",
    "{a,",
    "{a,number,::",
    "{a,plural,",
    "{a,select,other{",
    " ",
];

const texts = [
    ...pieces.map((piece) =>
        piece.repeat(Math.ceil(hostileLength / piece.length)),
    ),
    `{a, number, ::${".".repeat(hostileLength)}}`,
    `{a, number, ::.${"0".repeat(hostileLength)}}`,
    `{a, number, ::${"percent ".repeat(hostileLength / 8)}}`,
    `{a, date, ::${"y".repeat(hostileLength)}}`,
    `{a, date, '${"{".repeat(hostileLength)}`,
    `{a, plural, ${"=1 {x} ".repeat(hostileLength / 7)}other {x}}`,
    `{a, select, ${Array.from({ length: 10_000 }, (_, i) => `k${i} {}`).join(" ")} other {}}`,
    "{a,plural,other{#}}".repeat(hostileLength / 20),
];

/** Runs a call and expects it to end in time. */
function inTime(call: () => unknown): void {
    const started = performance.now();
    call();
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
}

describe("hostile input", () => {
    it.each(texts.map((text) => [text.slice(0, 16), text]))(
        "reads or refuses %j in time",
        (_start, text) => {
            for (const source of [text, `{a, plural, other {${text}`]) {
                inTime(() => parseMessage(source));
                inTime(() =>
                    createTranslator({
                        catalogs: { en: { a: source } },
                        locale: "en",
                    }).translate("a", { a: 1 }),
                );
                inTime(() =>
                    checkTranslations({
                        sourceLocale: "en",
                        catalogs: { en: { a: source }, pl: { a: source } },
                    }),
                );
                if (parseMessage(source).success) {
                    inTime(() => pseudolocalize(source));
                }
            }
        },
    );

    it("refuses a message nested past the limit", () => {
        expect(parseMessage("<a>".repeat(64) + "</a>".repeat(64)).success).toBe(
            true,
        );
        expect(parseMessage("<a>".repeat(65) + "</a>".repeat(65))).toEqual({
            success: false,
            reason: "The message is nested more than 64 levels deep.",
            index: 192,
        });
        const branch = "{a,select,other{".repeat(65) + "}}".repeat(65);
        expect(parseMessage(branch).success).toBe(false);
    });

    it("stops at a catalog that contains itself", () => {
        const catalog: Record<string, unknown> = {};
        catalog["a"] = catalog;
        catalog["b"] = catalog;
        const catalogs = { en: catalog as MessageCatalogType };

        inTime(() =>
            expect(() =>
                checkTranslations({ sourceLocale: "en", catalogs }),
            ).toThrow(RangeError),
        );
        inTime(() =>
            expect(
                getMessage({
                    catalogs,
                    key: "a.".repeat(1000) + "x",
                    locale: "en",
                }),
            ).toBeUndefined(),
        );
    });

    it("formats a long plural quickly", () => {
        inTime(() =>
            formatMessage({
                message: "{n, plural, other {#}}".repeat(5000),
                locale: "en",
                values: { n: 5 },
            }),
        );
    });
});
