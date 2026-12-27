import { describe, expect, it } from "vitest";
import { transliterate } from "./transliterate.js";

describe("transliterate", () => {
    it("maps Latin, Greek, Cyrillic, Arabic, Hebrew, and Devanagari", () => {
        expect(transliterate("Äpfel")).toBe("Apfel");
        expect(transliterate({ text: "Äpfel", locale: "de" })).toBe("Aepfel");
        expect(transliterate({ text: "Größe", locale: "de-DE" })).toBe(
            "Groesse",
        );
        expect(transliterate("β")).toBe("v");
        expect(transliterate("Привет")).toBe("Privet");
        expect(transliterate("ب")).toBe("b");
        expect(transliterate("ש")).toBe("sh");
        expect(transliterate("क")).toBe("k");
        expect(transliterate("")).toBe("");
        expect(transliterate({ text: "Äpfel", locale: "en_US" })).toBe("Apfel");
        expect(transliterate({ text: "a", locale: "" })).toBe("a");
    });

    it.each([
        { locale: ["en", "de"] as const, expected: "Aepfel" },
        { locale: "en", expected: "Apfel" },
    ])("maps with a locale", ({ locale, expected }) => {
        expect(transliterate({ text: "\u00c4pfel", locale })).toBe(expected);
    });

    it.each([
        { text: "\u1e69", expected: "s" },
        { text: "\u01ff", expected: "o" },
        { text: "e\u0301", expected: "e" },
        { text: "한국", expected: "한국" },
        { text: "👨‍👩‍👧", expected: "👨‍👩‍👧" },
        { text: "\uD800", expected: "\uD800" },
        { text: "مرحبا", expected: "mrhba" },
        { text: "你好", expected: "你好" },
    ])("maps $text", ({ text, expected }) => {
        expect(transliterate(text)).toBe(expected);
    });

    it("applies German spelling to a decomposed umlaut", () => {
        expect(transliterate({ text: "A\u0308pfel", locale: "de" })).toBe(
            "Aepfel",
        );
    });

    it("handles a German letter followed by a long run of marks", () => {
        expect(
            transliterate({
                text: "a\u0308" + "\u0301".repeat(40),
                locale: "de",
            }),
        ).toBe("ae");
    });

    it.each([
        ["Ђ", "Dj"],
        ["ђ", "dj"],
        ["Ј", "J"],
        ["ј", "j"],
        ["Љ", "Lj"],
        ["љ", "lj"],
        ["Њ", "Nj"],
        ["њ", "nj"],
        ["Ћ", "C"],
        ["ћ", "c"],
        ["Џ", "Dz"],
        ["џ", "dz"],
        ["Ѕ", "Dz"],
        ["ѕ", "dz"],
        ["Ѓ", "Gj"],
        ["ѓ", "gj"],
        ["Ќ", "Kj"],
        ["ќ", "kj"],
    ])("maps %s to %s", (letter, expected) => {
        expect(transliterate(letter)).toBe(expected);
    });

    it("maps whole words", () => {
        expect(transliterate("Ђорђе")).toBe("Djordje");
        expect(transliterate("Љубљана")).toBe("Ljubljana");
        expect(transliterate("Скопје")).toBe("Skopje");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "Äpfel", locale: "de" });
        expect(transliterate(input)).toBe("Aepfel");
        expect(input).toEqual({ text: "Äpfel", locale: "de" });
    });

    it("finishes a long run of marks quickly", () => {
        const start = performance.now();
        expect(transliterate("a" + "\u0301".repeat(100_000))).toBe("a");
        expect(performance.now() - start).toBeLessThan(3000);
    });

    it.each([
        ["नमस्ते", "namaste"],
        ["भारत", "bharat"],
        ["कमल और फल", "kamal aur phal"],
        ["हिंदी", "hindi"],
    ])("writes the unwritten vowel of %s", (text, latin) => {
        expect(transliterate(text)).toBe(latin);
    });
});

describe("transliterate signs of modern text", () => {
    it.each([
        ["ज़रा", "zara"],
        ["फ़िल्म", "film"],
        ["सड़क", "sadak"],
        ["कृष्ण", "krishna"],
        ["ऋषि", "rishi"],
        ["डॉक्टर", "doktar"],
        ["ऑफ़िस", "ofis"],
        ["बँक", "bank"],
        ["बॅट", "bet"],
        ["बाळ", "bal"],
        ["ॐ", "om"],
        ["२०२६।", "2026."],
        ["رئيس", "ryys"],
        ["مسؤول", "mswwl"],
        ["سؤال", "swal"],
        ["خانهٔ", "khanh"],
        ["क्\u200dष", "ksh"],
    ])("maps %s", (text, expected) => {
        expect(transliterate(text)).toBe(expected);
    });
});

describe("transliterate letters beyond Russian and Arabic", () => {
    it.each([
        ["کتاب فارسی", "ktab farsy"],
        ["گل", "gl"],
        ["پچژ", "pchzh"],
        ["ٹڈڑ", "tdr"],
        ["ںھہۃە", "nhhhh"],
        ["ے ۓ ۂ ۀ", "e e h h"],
        ["Қазақстан", "Qazaqstan"],
        ["ӘҒҢӨҰҮҺ", "AGHNGOUUH"],
        ["әғңөұүһ", "aghngouuh"],
        ["ҲҶӢӮ ҳҷӣӯ", "HJIU hjiu"],
        ["Ўў", "Ww"],
    ])("maps %s", (text, latin) => {
        expect(transliterate(text)).toBe(latin);
    });

    it("keeps a word in capitals in capitals", () => {
        expect(transliterate("ЩУКА")).toBe("SHCHUKA");
        expect(transliterate("ЁЖИК")).toBe("YOZHIK");
        expect(transliterate("ЮЛИЯ")).toBe("YULIYA");
        expect(transliterate("Щука Юля")).toBe("Shchuka Yulya");
        expect(transliterate("Я")).toBe("Ya");
    });
});

describe("transliterate common Devanagari names and words", () => {
    it.each(
        (
            "हिन्दी:hindi भारत:bharat दिल्ली:dilli पानी:pani मुंबई:mumbai " +
            "नमस्ते:namaste कृष्ण:krishna राम:ram सीता:sita गीता:gita सिंह:singh " +
            "शर्मा:sharma वर्मा:varma गुप्ता:gupta मिश्रा:mishra चंद्र:chandra " +
            "सूर्य:surya आदित्य:aditya गंगा:ganga पटेल:patel कुमार:kumar " +
            "प्रिया:priya राहुल:rahul अमित:amit संजय:sanjay लक्ष्मी:lakshmi " +
            "गणेश:ganesh पूजा:puja ज्ञान:gyan नागपुर:nagpur कानपुर:kanpur " +
            "जयपुर:jaypur लखनऊ:lakhnau कोलकाता:kolkata सपना:sapna " +
            "जनता:janta भगवान:bhagvan समझना:samajhna कमल:kamal अजय:ajay"
        )
            .split(" ")
            .map((pair) => pair.split(":") as [string, string]),
    )("writes %s as %s", (text, latin) => {
        expect(transliterate(text)).toBe(latin);
    });

    it("drops the marks of accented Latin and hamza-carrying letters", () => {
        expect(transliterate("ÀÉÎÕÜÝÇÑ àéîõüÿçñ ŠŽ İ")).toBe(
            "AEIOUYCN aeiouycn SZ I",
        );
        expect(transliterate("أ ؤ ئ إ آ")).toBe("a w y i aa");
        expect(transliterate("й ё ї ѓ ќ ў")).toBe("y yo yi gj kj w");
    });
});
