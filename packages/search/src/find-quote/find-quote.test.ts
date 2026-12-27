import { getLevenshteinDistance } from "@sgx4u/string";
import { describe, expect, it } from "vitest";
import { findQuote } from "./find-quote.js";

/** The part of the text that `findQuote` points at. */
const found = (quote: string, text: string): string | undefined => {
    const range = findQuote({ quote, text });

    return range && text.slice(range.start, range.end);
};

describe("findQuote", () => {
    it("ignores case, white space and the form of quotes", () => {
        const text = "He said:\n“We ship  on\r\n\tFriday.”";
        expect(found('"we ship on friday."', text)).toBe(
            "“We ship  on\r\n\tFriday.”",
        );
        expect(findQuote({ quote: "we ship on Monday", text })).toBeUndefined();
    });

    it("reads dashes, ellipses, guillemets and invisible characters", () => {
        expect(found("a - b... 'c'", "x A — b… ‘C’ y")).toBe("A — b… ‘C’");
        expect(found('"oui"', "«oui»")).toBe("«oui»");
        expect(found("example", "an ex\u00ADam\u2060ple")).toBe(
            "ex\u00ADam\u2060ple",
        );
    });

    it.each([..."\u02BC\u2018\u2019\u201A\u201B\u2032"])(
        "reads %s as a straight single quote",
        (mark) => {
            expect(found("6' tall", `6${mark} tall`)).toBe(`6${mark} tall`);
        },
    );

    it("reads a double prime as a straight double quote", () => {
        expect(found('6" pipe', "a 6\u2033 pipe")).toBe("6\u2033 pipe");
    });

    it("drops quote marks and space around the quote", () => {
        expect(found('  "ship it"  ', "Please ship it now")).toBe("ship it");
        expect(found("'ship it'", "Please ship it now")).toBe("ship it");
        expect(found('""', "a")).toBeUndefined();
    });

    it("gives the first place and compares composed and decomposed text", () => {
        expect(findQuote({ quote: "ab", text: "ab ab" })).toEqual({
            start: 0,
            end: 2,
            similarity: 1,
        });
        expect(found("caf\u00E9 au", "Un cafe\u0301 au lait")).toBe(
            "cafe\u0301 au",
        );
        expect(found("ΟΔΟΣ", "η οδος")).toBe("οδος");
    });

    it("keeps accents and punctuation", () => {
        expect(found("cafe", "café")).toBeUndefined();
        expect(found("yes, no", "yes no")).toBeUndefined();
    });

    it("gives undefined for an empty quote or text", () => {
        expect(found("", "a")).toBeUndefined();
        expect(found("  \n", "a b")).toBeUndefined();
        expect(found("a", "")).toBeUndefined();
    });

    it("matches whole words at both ends", () => {
        expect(found("we can", "We cannot refund this.")).toBeUndefined();
        expect(found("the price is 1", "The price is 100.")).toBeUndefined();
        expect(found("he is able", "she is able")).toBeUndefined();
        expect(found("legal", "The sale was illegal.")).toBeUndefined();
        expect(found("we can", "We can\u2019t.")).toBeUndefined();
        expect(found("t stop", "don't stop")).toBeUndefined();
        expect(found("costs 1", "It costs 1.5 or 1,000")).toBeUndefined();
        expect(found("5 or", "1.5 or 2")).toBeUndefined();
        expect(found("\u0915", "\u0915\u0940")).toBeUndefined();
        expect(found("legal", "illegal, but legal.")).toBe("legal");
        expect(findQuote({ quote: "legal", text: "illegal legal" })).toEqual({
            start: 8,
            end: 13,
            similarity: 1,
        });
        expect(found("price is 1", "The price is 1.")).toBe("price is 1");
        expect(found("(a)", "x(a)y")).toBe("(a)");
        expect(found("legal", "'legal'")).toBe("legal");
    });

    it("needs no word break in a script without spaces", () => {
        expect(found("京都", "東京都庁")).toBe("京都");
        expect(found("iPhone", "新しいiPhoneを")).toBe("iPhone");
        expect(found("コー", "コーヒー")).toBe("コー");
        expect(found("価格は1", "価格は100円")).toBeUndefined();
    });

    it.each([
        ["\u0E22\u0E32\u0E17\u0E35", "\u0E22\u0E32\u0E17\u0E35\u0E48"],
        ["\u0E01", "\u0E01\u0E34\u0E19"],
        ["\u0E21", "\u0E21\u0E49\u0E32"],
        ["\u0E01", "\u0E01\u0E33"],
        ["\u0E33", "\u0E01\u0E33"],
        ["\u1780", "\u1780\u17D2\u1780"],
        // Vowel signs that take a place of their own, and stacked consonants.
        ["\u1780", "\u1780\u17B6"],
        ["\u1000", "\u1000\u102C"],
        ["\u1000", "\u1000\u1039\u1000"],
        ["\u0E81", "\u0E81\u0EB3"],
        ["5", "5\uFE0F\u20E3"],
        ["\u{1F44D}", "\u{1F44D}\u{1F3FD}"],
        ["\u{1F468}", "\u{1F468}\u200D\u{1F469}"],
        ["\u{1F469}", "\u{1F468}\u200D\u{1F469}"],
    ])("keeps the written character of %s in %s whole", (quote, text) => {
        expect(found(quote, text)).toBeUndefined();
    });

    it("takes a symbol with or without its variation selector", () => {
        expect(found("\u2764", "\u2764\uFE0F")).toBe("\u2764\uFE0F");
    });

    it.each([
        ["\u0661", "\u0661\u066C\u0660\u0660\u0660"],
        ["the price is 1", "the price is 1\u066B5"],
        ["meet at 10", "We meet at 10:30."],
        ["30", "We meet at 10:30."],
        ["10", "\uFF11\uFF10\uFF1A\uFF13\uFF10"],
        ["10", "\uFF11\uFF10\uFF0E\uFF15"],
    ])("does not cut the number: %s in %s", (quote, text) => {
        expect(found(quote, text)).toBeUndefined();
    });

    it.each([...".,:/\u00B7\u2044\u066B\u066C\uFF0C\uFF0E\uFF0F\uFF1A"])(
        "keeps two numbers joined by %s whole",
        (separator) => {
            const text = `12${separator}34`;
            expect(found("12", text)).toBeUndefined();
            expect(found("34", text)).toBeUndefined();
            expect(found(text, text)).toBe(text);
        },
    );

    it("takes a number before a colon that no digit follows", () => {
        expect(found("item 10", "item 10: ready")).toBe("item 10");
    });

    it("compares Korean syllables with their parts", () => {
        const composed = "한글 문서";
        const parts = composed.normalize("NFD");
        expect(found(composed, `x ${parts} y`)).toBe(parts);
        expect(found(parts, `x ${composed} y`)).toBe(composed);
    });

    it("passes many partial places in time", () => {
        const text = "a".repeat(100_000);
        const started = performance.now();
        expect(found("a".repeat(50_000), text)).toBeUndefined();
        expect(performance.now() - started).toBeLessThan(10_000);
    });

    it("reads the modifier apostrophe as an apostrophe", () => {
        expect(findQuote({ quote: "пам", text: "памʼять" })).toBeUndefined();
        expect(findQuote({ quote: "can", text: "canʼt" })).toBeUndefined();
        expect(findQuote({ quote: "it's", text: "itʼs" })).toEqual({
            start: 0,
            end: 4,
            similarity: 1,
        });
    });

    it("reads full-width letters and digits as ordinary ones", () => {
        expect(
            findQuote({ quote: "abc 12", text: "型番ＡＢＣ　１２" }),
        ).toEqual({
            start: 2,
            end: 8,
            similarity: 1,
        });
    });
});

describe("findQuote guillemets", () => {
    it.each(["‹oui›", "›oui‹", "«oui»"])("reads %s as quotes", (quote) => {
        expect(findQuote({ quote, text: 'il dit "oui"' })).toEqual({
            start: 7,
            end: 12,
            similarity: 1,
        });
    });
});

describe("findQuote next to a number", () => {
    it.each<[string, string, boolean]>([
        // Decimals.
        ["5", "1.5 mg", false],
        ["1", "1.5 mg", false],
        ["5 mg", "Dose: .5 mg", false],
        ["05", "p < .05.", false],
        ["45", "r = .45,", false],
        [".5 mg", "Dose: .5 mg", true],
        [".5", "1.5", false],
        ["5", "page p.5", true],
        ["5 mg", "wait...5 mg", true],
        ["5", "(.5)", false],
        ["50", "$.50", false],
        ["5", "1·5 mg", false],
        ["5 mg", "．5 mg", false],
        ["5", "it is 5.", true],
        ["5", "服用.5", false],
        // Thousands.
        ["1", "1,000", false],
        ["000", "1,000", false],
        ["000", "1,00,000", false],
        ["1", "1'000", false],
        ["1", "1’000", false],
        ["000", "1 000", true],
        ["1", "１，０００", false],
        // Signs.
        ["5 mg", "-5 mg", false],
        ["5 mg", "−5 mg", false],
        ["5 mg", "–5 mg", false],
        ["5 mg", "+5 mg", false],
        ["5 mg", "±5 mg", false],
        ["5", "－5", false],
        ["5 mg", "＋5 mg", false],
        ["5 mg", "\u22135 mg", false],
        ["5 mg", "\uFE635 mg", false],
        ["5 mg", "\u066B5 mg", false],
        ["5", "(-5)", false],
        ["5", "10^-5", false],
        [".5", "-.5", false],
        ["-5 mg", "-5 mg", true],
        ["5", "温度は-5度", false],
        ["5", "- 5", true],
        // Ranges.
        ["5 mg", "3-5 mg", true],
        ["5 mg", "3–5 mg", true],
        ["3", "3-5 mg", true],
        ["5", "3 - 5", true],
        ["10%", "5%-10%", true],
        ["10 °C", "5 °C-10 °C", true],
        ["10", "5'-10", true],
        ["10", "5\u00B0-10", true],
        ["10", "5\u2030-10", true],
        ["5", "A-5", true],
        ["19", "COVID-19", true],
        // Fractions and dates.
        ["2 cups", "1/2 cups", false],
        ["1", "1/2 cups", false],
        ["2 cups", "1⁄2 cups", false],
        ["05", "12/05/2024", false],
        ["05", "2024-05-12", true],
        ["2024", "May 2024.", true],
        // Times and versions.
        ["30", "10:30", false],
        ["10", "10:30:45", false],
        ["2", "1.2.3", false],
        ["1.2", "1.2.3", false],
        ["1.2", "v1.2", false],
        ["2.0", "2.0-beta", true],
        // Currency.
        ["5", "$5", true],
        ["$5", "costs $5.", true],
        ["5", "-$5", false],
        ["$5", "-$5", false],
        ["$5 million", "−$5 million", false],
        ["5", "$-5", false],
        ["$5", "$3-$5", true],
        ["5", "$5.99", false],
        // Percent and units.
        ["5", "up 5%", true],
        ["5", "up 0.5%", false],
        ["5%", "-5%", false],
        ["5", "5 kg", true],
        ["5", "5kg", false],
        ["5 m", "5 m/s", true],
        ["5", "5½", false],
        ["10", "10⁵", false],
    ])("finds %s in %s: %s", (quote, text, isFound) => {
        expect(found(quote, text) !== undefined).toBe(isFound);
    });
});

describe("findQuote and flags", () => {
    it("does not match across two flags", () => {
        const text = "\u{1F1E7}\u{1F1EE}\u{1F1F3}\u{1F1F1}";
        expect(found("\u{1F1EE}\u{1F1F3}", text)).toBeUndefined();
        expect(found("\u{1F1F3}\u{1F1F1}", text)).toBe("\u{1F1F3}\u{1F1F1}");
    });

    it("does not cut a flag written with tag characters", () => {
        const england =
            "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}";
        expect(found("\u{1F3F4}", england)).toBeUndefined();
        expect(found(england.slice(0, 4), england)).toBeUndefined();
        expect(found(england, `the ${england} flag`)).toBe(england);
    });

    it("does not stop before a half-width voiced mark", () => {
        expect(found("\uFF76", "\uFF76\uFF9E")).toBeUndefined();
        expect(found("\uFF76\uFF9E", "\uFF76\uFF9E")).toBe("\uFF76\uFF9E");
    });
});

describe("findQuote and a dash before a number", () => {
    it.each([
        ["5 of them", "guests \u20145 of them\u2014 left", 8],
        ["5 of them", "guests\u20155 of them", 7],
        ["5 of them", "guests \u20155 of them", 8],
        ["$5", "it cost \u2014$5\u2014 more", 9],
        ["5", "it cost \u2014$5\u2014 more", 10],
    ])("finds %s after a long dash in %s", (quote, text, start) => {
        expect(findQuote({ quote, text })).toEqual({
            start,
            end: start + quote.length,
            similarity: 1,
        });
    });

    it.each([
        "at -5 mg",
        "at \u20135 mg",
        "at \u22125 mg",
        "at \u2014.5 mg",
        "at \u2014-5 mg",
        "at -$5 mg",
    ])("does not find 5 mg in %s", (text) => {
        expect(findQuote({ quote: "5 mg", text })).toBeUndefined();
    });
});

describe("findQuote with minimumSimilarity", () => {
    const near = (
        quote: string,
        text: string,
        minimumSimilarity = 0.7,
    ): [string, number] | undefined => {
        const range = findQuote({ quote, text, minimumSimilarity });

        return range && [text.slice(range.start, range.end), range.similarity];
    };
    const text = "Note: we will ship the order on Friday, at noon.";

    it("gives the passage with a changed, dropped or added word", () => {
        expect(near("we will send the order on friday", text)).toEqual([
            "we will ship the order on Friday",
            29 / 32,
        ]);
        expect(near("we will ship order on friday", text)?.[0]).toBe(
            "we will ship the order on Friday",
        );
        expect(near("we will ship the new order on friday", text)?.[0]).toBe(
            "we will ship the order on Friday",
        );
    });

    it("finds a quote with misread letters", () => {
        expect(near("the order on Friday", "tbe 0rder on Fr1day.")).toEqual([
            "tbe 0rder on Fr1day",
            16 / 19,
        ]);
    });

    it("keeps the default and an exact quote as they are", () => {
        const quote = "we will send the order";
        expect(findQuote({ quote, text })).toBeUndefined();
        expect(
            findQuote({ quote, text, minimumSimilarity: 1 }),
        ).toBeUndefined();
        expect(near("ship the order", text, 0)).toEqual(["ship the order", 1]);
        expect(near('"ship the order"', text)).toEqual(["ship the order", 1]);
    });

    it("takes a passage at the minimum and not below it", () => {
        expect(near("abcdefghij", "abcdefgxyz", 0.7)).toEqual([
            "abcdefgxyz",
            0.7,
        ]);
        expect(near("abcdefghij", "abcdefgxyz", 0.71)).toBeUndefined();
    });

    it("gives the closest passage, then the first, then the shortest", () => {
        const twice = "the red cat. the bad cat.";
        expect(
            findQuote({
                quote: "the old cat",
                text: twice,
                minimumSimilarity: 0.5,
            }),
        ).toEqual({ start: 0, end: 11, similarity: 9 / 11 });
        expect(near("the bad cat!", twice)?.[0]).toBe("the bad cat");
    });

    it("takes an ellipsis whole", () => {
        expect(
            findQuote({
                quote: "the and.",
                text: "the end\u2026",
                minimumSimilarity: 0.5,
            }),
        ).toEqual({ start: 0, end: 7, similarity: 0.75 });
    });

    it("does not cut a word, a number or a written character", () => {
        expect(near("we can ship", "we cannot ship.")?.[0]).toBe(
            "we cannot ship",
        );
        expect(near("dose 5 mg", "dose -5 mg")).toEqual(["dose -5 mg", 8 / 9]);
        expect(near("price 10", "price 10.5", 0.5)?.[0]).toBe("price 10.5");
        expect(
            near("\u0915\u0915\u0915", "\u0915\u0915\u0915\u0940", 0.5),
        ).toEqual(["\u0915\u0915\u0915\u0940", 2 / 3]);
    });

    it("keeps outer quote marks when the source has them", () => {
        const find = (quote: string, text: string): string | undefined => {
            const range = findQuote({ quote, text, minimumSimilarity: 0.7 });

            return range && text.slice(range.start, range.end);
        };

        expect(
            find('"alpha" and "beta"', 'he wrote "alpha" or "beta" here'),
        ).toBe('"alpha" or "beta"');
        expect(find('"we ship on Monday"', "So we ship on Sunday.")).toBe(
            "we ship on Sunday",
        );
    });

    it("prefers the form without quote marks when both are as close", () => {
        expect(near('"abcdefgh"', '"abcd zzzzzz efgh', 0.5)).toEqual([
            "abcd",
            0.5,
        ]);
    });

    it("reads a script without spaces", () => {
        expect(near("東京都の天気", "今日の東京都は天気です")).toEqual([
            "東京都は天気",
            5 / 6,
        ]);
    });

    it("gives undefined when nothing is shared or nothing is asked for", () => {
        expect(near("abc", "xyz", 0)).toBeUndefined();
        expect(near("", "xyz", 0)).toBeUndefined();
        expect(near("abc", "", 0)).toBeUndefined();
        expect(near("abc", "   ", 0)).toBeUndefined();
        expect(near("abc", "abc", 1.5)).toBeUndefined();
        expect(near("abc", "abd", Number.NaN)).toBeUndefined();
    });

    it("looks for a quote over 2,000 characters only as written", () => {
        const long = "word ".repeat(401).trim();
        expect(near(long, `x ${long}`, 0.5)?.[1]).toBe(1);
        expect(near(`${long} more`, long, 0.5)).toBeUndefined();
        const atLimit = "a".repeat(2000);
        expect(near(atLimit, `${"a".repeat(1999)}b`, 0.9)?.[1]).toBe(0.9995);
    });

    it("searches 100,000 characters for a long quote in time", () => {
        const source = "lorem ipsum dolor sit amet ".repeat(3_704);
        const quote = `${source.slice(0, 1_990)}zzz`;
        const started = performance.now();
        expect(near(quote, source.slice(5), 0.9)).toBeDefined();
        expect(performance.now() - started).toBeLessThan(10_000);
    });

    it("agrees with trying every passage of whole words", () => {
        const random = createRandom(7);
        const pick = (longest: number): string =>
            Array.from({ length: 1 + random(longest) }, () =>
                Array.from(
                    { length: 1 + random(4) },
                    () => "abc"[random(3)],
                ).join(""),
            ).join(" ");

        for (let round = 0; round < 1500; round += 1) {
            const quote = pick(round % 50 === 0 ? 30 : 5);
            const source = pick(round % 50 === 0 ? 60 : 9);
            expect(
                findQuote({ quote, text: source, minimumSimilarity: 0 }),
                `${quote} | ${source}`,
            ).toEqual(findByTrying(quote, source));
        }
    });
});

/** A small repeatable source of whole numbers below `limit`. */
function createRandom(seed: number): (limit: number) => number {
    let state = seed;

    return (limit) => {
        state = (state * 48_271) % 2_147_483_647;

        return state % limit;
    };
}

/** The answer for plain lower-case words, by trying every passage of words. */
function findByTrying(
    quote: string,
    text: string,
): { start: number; end: number; similarity: number } | undefined {
    const words = [...text.matchAll(/\S+/g)];
    let best: { start: number; end: number; distance: number } | undefined;
    // An exact passage is the first whole one, so the same order holds.
    for (const [first, { index: start }] of words.entries()) {
        for (const last of words.slice(first)) {
            const end = last.index + last[0].length;
            const distance = getLevenshteinDistance({
                first: quote,
                second: text.slice(start, end),
            }) as number;
            if (distance < (best?.distance ?? quote.length)) {
                best = { start, end, distance };
            }
        }
    }

    return (
        best && {
            start: best.start,
            end: best.end,
            similarity: (quote.length - best.distance) / quote.length,
        }
    );
}
