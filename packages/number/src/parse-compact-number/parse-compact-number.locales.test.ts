import { describe, expect, it } from "vitest";
import { parseCompactNumber } from "./parse-compact-number.js";

const letters = [..."abcdefghijklmnopqrstuvwxyz"];
const pairs = letters.flatMap((first) =>
    letters.map((second) => first + second),
);

/** Every language `Intl` has data for. */
const languages = Intl.NumberFormat.supportedLocalesOf(
    pairs.concat(pairs.flatMap((pair) => letters.map((third) => pair + third))),
    { localeMatcher: "lookup" },
);

/** The regions and scripts that write compact numbers unlike their language. */
const variants = (
    "ar-BH az-Cyrl bs-Cyrl de-AT de-CH en-GB en-IN es-AR es-MX es-US fa-AF " +
    "fr-CA hi-Latn kk-CN kok-Latn ks-Deva ku-IQ kxv-Deva pa-PK pt-AO sd-IN " +
    "se-FI sr-Latn sr-ME sw-CD sw-KE ur-IN uz-AF uz-Cyrl yo-BJ yrl-CO " +
    "yue-CN zh-HK zh-TW"
).split(" ");

/** Numbers that, times powers of ten, take every plural form of a word. */
const leads = [
    1, 1.2, 1.5, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 21, 22, 25, 101, 102, 103,
    111,
];
const values = leads.flatMap((lead) =>
    Array.from({ length: 13 }, (_, index) => lead * 10 ** (index + 2)).filter(
        (value) => value < 1e15,
    ),
);

/**
 * The word for a crore where the data of `Intl` writes it for another size too:
 * the Nepali long `१ करोड` for a million, and the Bengali short `১কো` for a
 * hundred thousand million.
 */
const twoSizes: Record<string, string> = { bn: "কো", ne: "करोड" };

describe("parseCompactNumber in every locale of Intl", () => {
    it.each(["short", "long"] as const)(
        "reads what %s compact notation writes",
        (compactDisplay) => {
            const unread: string[] = [];
            for (const locale of [...languages, ...variants]) {
                const formatter = new Intl.NumberFormat(locale, {
                    notation: "compact",
                    compactDisplay,
                });
                const [language = ""] = locale.split("-");
                const texts = new Set<string>();
                for (const value of values.concat(-1500, -2e6)) {
                    const text = formatter.format(value);
                    // Some locales write a size as a word with no digit.
                    if (!/\p{Nd}/u.test(text) || texts.has(text)) continue;
                    texts.add(text);
                    // Compact notation rounds, so compare with what it shows.
                    const read = parseCompactNumber({ text, locale });
                    const word = twoSizes[language];
                    const isRight =
                        word !== undefined &&
                        new RegExp(`\\p{Nd}\\s?${word}$`, "u").test(text)
                            ? read === undefined
                            : formatter.format(read ?? NaN) === text;
                    if (!isRight) {
                        unread.push(`${locale} ${text} ${read}`);
                    }
                }
            }
            expect(languages.length).toBeGreaterThan(100);
            expect(unread.slice(0, 20)).toEqual([]);
        },
        60_000,
    );
});
