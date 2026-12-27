import { describe, expect, it } from "vitest";
import { findHiddenCharacters } from "./find-hidden-characters.js";

describe("findHiddenCharacters", () => {
    it.each([
        ["a\u{E0041}", "tag"],
        ["a\u200B", "invisible"],
        ["a\u00AD", "invisible"],
        ["a\u2060", "invisible"],
        ["\uFEFFa", "invisible"],
        ["a\u200D", "invisible"],
        ["a\u200Db", "invisible"],
        ["\u0628\u200Ca", "invisible"],
        ["a\u202Eb", "bidi"],
        ["a\u2067b", "bidi"],
        ["a\u200Eb", "bidi"],
        ["a\uFE0F", "variation-selector"],
        ["a\u{E0100}", "variation-selector"],
        ["a\u180B", "variation-selector"],
        ["a.\uFE00", "variation-selector"],
        ["\u201C\uFE02", "variation-selector"],
        ["+\u{E0100}", "variation-selector"],
        ["1\uFE0F", "variation-selector"],
        ["\u2764\uFE0F\uFE0F", "variation-selector"],
        ["a\u0000", "control"],
        ["a\u001B", "control"],
        ["a\u0085", "control"],
        ["\u3164", "blank"],
        ["\u2800", "blank"],
        ["\uFFA0", "blank"],
        ["a\u180E", "invisible"],
        ["\u1820\u180E ", "invisible"],
        ["a\u200Cb", "invisible"],
        ["a \u200C\u0647\u0627", "invisible"],
        ["\u845B\u180B", "variation-selector"],
    ])("lists one character of %j as %s", (text, kind) => {
        const found = findHiddenCharacters(text);

        expect(found.map((character) => character.kind)).toEqual([kind]);
    });

    it.each([
        "",
        "plain text,\twith\r\nlines",
        "👨‍👩‍👧‍👦",
        "👩🏽‍💻",
        "🏳️‍🌈",
        "❤️ ©︎ 1️⃣ #️⃣",
        "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
        "\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}",
        "\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}",
        "می\u200Cخواهم",
        "\u0928\u092E\u0938\u094D\u200Dते",
        "\u0D23\u0D4D\u200D ",
        "שלום \u200Fabc\u200E",
        "\u845B\u{E0100}",
        "\u2229\uFE00",
        "\u1820\u180B",
        "\u1820\u182F\u180E\u1820",
        "\u1820\u180B\u200D\u1820",
        "\u06F1\u06F3\u06F9\u06F0\u200C\u0647\u0627",
        "PDF\u200C\u0647\u0627",
        "\u0800\u200F.",
        "\u{10D00}\u200F.",
        "\u{10D00}\u200C\u{10D01}",
        "\uA98F\u200C\uA992",
        "\u1B13\u200C\u1B14",
        "\u1A20\u200C\u1A21",
        "\u{11107}\u200C\u{11108}",
        "\uABC0\u200C\uABC1",
        "\u{11380}\u200C\u{11381}",
        "\u{16D43}\u200D\u{16D44}",
        "a\u00A0b\u3000c",
        "\u06F1\u06F4\u06F0\u06F0 \u0647\u200D",
        "\u0647\u200D.",
        "\u1A15\u1A17\u200D\u1A10",
        "\u201C\uFE00\u597D\u201D\uFE01",
        "\u597D\u3002\uFE00\uFF0C\uFE01",
        "\u{118D4}\u200D\u{118D4}",
        "\u{10B00}\u200C\u{10B01}",
        "\u{10B40}\u200C\u{10B41}",
    ])("allows the ordinary use in %j", (text) => {
        expect(findHiddenCharacters(text)).toEqual([]);
    });

    it.each([
        ["\u2800\uFE0F", 2],
        ["\u17B4\u200D", 2],
        ["\u180B\u180B", 2],
        ["\u1820\u180B\u180B\u180B", 2],
        ["\u0628\u200C\u17B4", 2],
        ["\u0647\u200D\u200D", 1],
        ["\u3002\uFE00\uFE00", 1],
    ])(
        "lets no hidden character make another ordinary in %j",
        (text, count) => {
            expect(findHiddenCharacters(text)).toHaveLength(count);
        },
    );

    it("judges a neighbour of a kind not asked for the same way", () => {
        const text = "\u17B4\u200D";

        expect(
            findHiddenCharacters({ text, kinds: ["invisible"] }),
        ).toHaveLength(2);
        expect(
            findHiddenCharacters({
                text: "\u2800\uFE0F",
                kinds: ["variation-selector"],
            }),
        ).toHaveLength(1);
    });

    it("gives the place, the code point and the name", () => {
        expect(findHiddenCharacters("😀\u200B\u{E0041}")).toEqual([
            {
                kind: "invisible",
                index: 2,
                length: 1,
                codePoint: 0x200b,
                name: "ZERO WIDTH SPACE",
            },
            { kind: "tag", index: 3, length: 2, codePoint: 0xe0041 },
        ]);
    });

    it("keeps to the kinds asked for", () => {
        const text = Object.freeze("a\u200B\u0000");
        const kinds = ["control"] as const;

        expect(findHiddenCharacters({ text, kinds })).toEqual([
            {
                kind: "control",
                index: 2,
                length: 1,
                codePoint: 0,
                name: "NULL",
            },
        ]);
        expect(findHiddenCharacters({ text, kinds: [] })).toEqual([]);
    });

    it("lists only the second of a doubled non-joiner that joins letters", () => {
        const found = findHiddenCharacters("می\u200C\u200Cخواهم");

        expect(found.map((character) => character.index)).toEqual([3]);
    });

    it.each([
        ["सि\u200Bतम", 1],
        ["ب\u2060ت", 1],
        ["ᠠ\u180E", 1],
    ])(
        "lists a character that does no work between the letters of %j",
        (text, count) => {
            expect(findHiddenCharacters(text)).toHaveLength(count);
        },
    );

    it("lists isolates and overrides in right-to-left text too", () => {
        expect(
            findHiddenCharacters("مرحبا \u2068Bob\u2069 \u202Ea\u202C").map(
                ({ codePoint }) => codePoint,
            ),
        ).toEqual([0x2068, 0x2069, 0x202e, 0x202c]);
    });
});
