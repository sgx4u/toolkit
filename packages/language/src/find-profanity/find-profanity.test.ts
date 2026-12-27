import { describe, expect, it } from "vitest";
import { findProfanity } from "./find-profanity.js";

/** The listed words found in `text`. */
function listWords(text: string): string[] {
    return findProfanity(text).map((match) => match.word);
}

describe("findProfanity", () => {
    it("finds whole words with their place in the text", () => {
        const text = "Well, SHIT! You Bastard.";
        const matches = findProfanity(text);
        expect(matches).toEqual([
            { word: "shit", start: 6, end: 10 },
            { word: "bastard", start: 16, end: 23 },
        ]);
        expect(text.slice(6, 10)).toBe("SHIT");
    });

    it("finds a long word quickly in text written without spaces", () => {
        const word = "\u30d0".repeat(100);
        const started = Date.now();
        const matches = findProfanity({
            text: "\u30d0".repeat(100_000),
            locale: "ja",
            extraWords: [word],
        });
        expect(matches.length).toBeGreaterThan(0);
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it.each([
        "A class in Scunthorpe",
        "The assassin passed the assessment in Essex and Sussex",
        "Shitake mushrooms, cocktails and Dick Van Dyke",
        "Order 455 costs $100, not 5! Call 1-800",
        "a*s and 2*3 and **bold** and as*",
        "aaas is a society",
        "",
    ])("finds nothing in %j", (text) => {
        expect(findProfanity(text)).toEqual([]);
    });

    it("reads an underscore as a space between words", () => {
        expect(listWords("as an ass_ignment")).toEqual(["ass"]);
    });

    it.each([
        "blue tits",
        "a flame retard that retards fire",
        "a fagot of sticks",
        "Boeing 717s and 455s",
    ])("finds no ordinary word or number in %j", (text) => {
        expect(findProfanity(text)).toEqual([]);
    });

    it("lets an allowed name through", () => {
        expect(
            findProfanity({ text: "Kike is here", allowedWords: ["kike"] }),
        ).toEqual([]);
    });

    it.each([
        ["ja", "これはバカです", "バカ", 3],
        ["zh", "他真是傻逼啊", "傻逼", 3],
        ["th", "มึงมันเหี้ยจริง", "เหี้ย", 6],
    ])(
        "finds a word in %s text without spaces",
        (locale, text, word, start) => {
            expect(findProfanity({ text, locale, extraWords: [word] })).toEqual(
                [{ word, start, end: start + word.length }],
            );
            expect(
                findProfanity({
                    text,
                    locale,
                    extraWords: [word],
                    allowedWords: [word],
                }),
            ).toEqual([]);
        },
    );

    it("finds a listed word inside text without spaces", () => {
        expect(listWords("これはshitです")).toEqual(["shit"]);
    });

    it.each([
        ["sh1t", "shit"],
        ["$hit", "shit"],
        ["a$$", "ass"],
        ["@ss", "ass"],
        ["sh!t", "shit"],
        ["5lut", "slut"],
        ["s1ut", "slut"],
        ["f*ck", "fuck"],
        ["f**k", "fuck"],
        ["**shit**", "shit"],
        ["fuuuuck", "fuck"],
        ["shiiiit", "shit"],
        ["assss", "ass"],
        ["booooobs", "boobs"],
        ["FÜCK", "fuck"],
        ["xx_shit99", "shit"],
        ["bull-shit", "shit"],
        ["shit's", "shit"],
        ["shit!now", "shit"],
        ["ok|fuck", "fuck"],
    ])("reads %j", (text, word) => {
        expect(listWords(text)).toEqual([word]);
    });

    it("reads * in a word of up to 30 characters", () => {
        for (const [length, count] of [
            [30, 1],
            [31, 0],
        ] as const) {
            const word = `b${"a".repeat(length - 2)}c`;
            const text = `*${word.slice(1)}`.replace("*a", "b*");
            expect(findProfanity({ text, extraWords: [word] })).toHaveLength(
                count,
            );
        }
    });

    it("takes extra and allowed words", () => {
        const input = Object.freeze({
            text: "Darn, what an ass. Asses!",
            extraWords: Object.freeze(["DARN", ""]),
            allowedWords: Object.freeze(["ass"]),
        });
        expect(findProfanity(input).map((m) => m.word)).toEqual([
            "darn",
            "asses",
        ]);
        expect(findProfanity({ text: "a55", allowedWords: ["a55"] })).toEqual(
            [],
        );
        expect(
            findProfanity({ text: "fuuuck", allowedWords: ["fuck"] }),
        ).toEqual([]);
        expect(
            findProfanity({ text: "r2d2 420", extraWords: ["r2d2", "420"] }),
        ).toEqual([{ word: "r2d2", start: 0, end: 4 }]);
    });

    it.each(["darn\r", " darn", "darn "])(
        "ignores the spaces around the entry %j",
        (entry) => {
            expect(
                findProfanity({ text: "oh darn", extraWords: [entry] }),
            ).toEqual([{ word: "darn", start: 3, end: 7 }]);
            expect(
                findProfanity({
                    text: "oh darn",
                    extraWords: ["darn"],
                    allowedWords: [entry],
                }),
            ).toEqual([]);
        },
    );

    it("reads one capital before digits as a code, also for an entry", () => {
        expect(findProfanity({ text: "K2 k2", extraWords: ["K2"] })).toEqual([
            { word: "k2", start: 3, end: 5 },
        ]);
    });

    it("uses the built-in list for English only", () => {
        expect(findProfanity({ text: "shit", locale: "en-GB" })).toHaveLength(
            1,
        );
        expect(findProfanity({ text: "shit", locale: "en_US" })).toHaveLength(
            1,
        );
        expect(findProfanity({ text: "shit", locale: "de" })).toEqual([]);
        expect(
            findProfanity({
                text: "Scheiße",
                locale: "de",
                extraWords: ["scheiße"],
            }),
        ).toEqual([{ word: "scheiße", start: 0, end: 7 }]);
    });

    it("finishes long hostile text quickly", () => {
        const started = performance.now();
        findProfanity("*".repeat(100_000));
        findProfanity("a*".repeat(50_000));
        findProfanity("ab*c ".repeat(20_000));
        findProfanity(`${"!".repeat(100_000)}a`);
        findProfanity({
            text: "これはバカです".repeat(15_000),
            extraWords: ["バカ"],
        });
        expect(performance.now() - started).toBeLessThan(3000);
    });

    it("finds decomposed text and reports the caller's entry", () => {
        for (const word of ["ばか", "바보", "ё"]) {
            const text = word.normalize("NFD");
            expect(findProfanity({ text, extraWords: [word] })).toEqual([
                { word, start: 0, end: text.length },
            ]);
        }
        expect(
            findProfanity({ text: "cabron", extraWords: ["Cabrón"] }),
        ).toEqual([{ word: "cabrón", start: 0, end: 6 }]);
    });
});

describe("findProfanity word list", () => {
    it.each(["dipshits", "shitholes", "skanks", "fuckwits", "trannies"])(
        "finds the plural %s",
        (word) => {
            expect(listWords(word)).toEqual([word]);
        },
    );

    it("leaves a plural of a word that is left out", () => {
        expect(findProfanity("pussies and pussy willows")).toEqual([]);
    });
});

describe("findProfanity and ß", () => {
    it("reads ß as ss unless the text is not English", () => {
        expect(findProfanity("Ich aß")).toHaveLength(1);
        expect(findProfanity({ text: "Ich aß", locale: "de" })).toEqual([]);
    });

    it("reads a capital letter before digits as a code", () => {
        expect(findProfanity("Drive the A55 to Bangor, or two A55s")).toEqual(
            [],
        );
        expect(findProfanity("It costs A$5, or A$55.50")).toEqual([]);
        expect(findProfanity("a55")).toHaveLength(1);
        expect(findProfanity("SH17")).toHaveLength(1);
        expect(
            findProfanity({ text: "SH17 4AB", allowedWords: ["SH17"] }),
        ).toEqual([]);
        expect(findProfanity("A$$")).toHaveLength(1);
    });
});

describe("findProfanity with a Turkish locale", () => {
    it.each([
        { entry: "PİS", word: "pis" },
        { entry: "KIÇ", word: "kıç" },
    ])("reports the entry $entry as $word", ({ entry, word }) => {
        expect(
            findProfanity({ text: word, locale: "tr", extraWords: [entry] }),
        ).toEqual([{ word, start: 0, end: word.length }]);
    });

    it.each([
        { locale: "tr", entry: "sik", text: "sık SIK", finds: [] },
        { locale: "tr", entry: "sik", text: "sik SİK", finds: ["sik", "SİK"] },
        { locale: "tr", entry: "kıç", text: "kic KİÇ", finds: [] },
        { locale: "az", entry: "kıç", text: "kıc KIÇ", finds: ["kıc", "KIÇ"] },
        { locale: "tr", entry: "kıç", text: "k1ç k!ç", finds: ["k1ç", "k!ç"] },
        { locale: "tr", entry: "sik", text: "s1k s|k", finds: ["s1k", "s|k"] },
        { locale: "tr", entry: "at sik", text: "at sık", finds: [] },
        { locale: "tr", entry: "at sik", text: "AT SİK", finds: ["AT SİK"] },
        { locale: "en", entry: "sik", text: "sık SIK", finds: ["sık", "SIK"] },
    ])(
        "finds $finds for $entry in $text with $locale",
        ({ locale, entry, text, finds }) => {
            const matches = findProfanity({
                text,
                locale,
                extraWords: [entry],
            });
            expect(
                matches.map(({ start, end }) => text.slice(start, end)),
            ).toEqual(finds);
        },
    );

    it("lets through only the letter that is allowed", () => {
        expect(
            findProfanity({
                text: "sık sik",
                locale: "tr",
                extraWords: ["sık", "sik"],
                allowedWords: ["sık"],
            }),
        ).toEqual([{ word: "sik", start: 4, end: 7 }]);
    });
});

describe("findProfanity entries of several words", () => {
    const extraWords = ["v-bucks", "Son of a Gun", "y'all", "catch 22"];

    it.each([
        ["buy V-Bucks now", "v-bucks", "V-Bucks"],
        ["buy v bucks now", "v-bucks", "v bucks"],
        ["buy v-buck$!", "v-bucks", "v-buck$"],
        ["you son of a gun.", "son of a gun", "son of a gun"],
        ["son-of-a-gun", "son of a gun", "son-of-a-gun"],
        ["son  of\na guuun", "son of a gun", "son  of\na guuun"],
        ["hi y’all", "y'all", "y’all"],
        ["a catch-22", "catch 22", "catch-22"],
    ])("finds the entry in %j", (text, word, written) => {
        const [match, ...others] = findProfanity({ text, extraWords });
        expect(match?.word).toBe(word);
        expect(text.slice(match?.start, match?.end)).toBe(written);
        expect(others).toEqual([]);
    });

    it.each([
        "vbucks",
        "v. bucks",
        "son of a gunner",
        "a son. Of a gun",
        "y all",
    ])("finds nothing in %j", (text) => {
        expect(findProfanity({ text, extraWords })).toEqual([]);
    });

    it("prefers the entry to a listed word inside it, unless allowed", () => {
        const input = { text: "bull shit", extraWords: ["bull shit"] };
        expect(findProfanity(input).map((match) => match.word)).toEqual([
            "bull shit",
        ]);
        expect(
            findProfanity({ ...input, allowedWords: ["bull-shit"] }).map(
                (match) => match.word,
            ),
        ).toEqual(["shit"]);
    });

    it("finishes a long text with many entries quickly", () => {
        const started = performance.now();
        findProfanity({
            text: "son of a ".repeat(20_000),
            extraWords: Array.from({ length: 200 }, (_, i) => `son of a ${i}`),
        });
        expect(performance.now() - started).toBeLessThan(3000);
    });
});
