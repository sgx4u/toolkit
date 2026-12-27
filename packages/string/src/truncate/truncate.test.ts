import { describe, expect, it } from "vitest";
import { truncate } from "./truncate.js";

const family = "👨‍👩‍👧‍👦";

describe("truncate", () => {
    it("shortens on a unit boundary and trims a separator", () => {
        expect(truncate({ text: "hello world", maximumLength: 8 })).toBe(
            "hello w…",
        );
        expect(
            truncate({
                text: "hello world",
                maximumLength: 8,
                separator: " ",
            }),
        ).toBe("hello…");
        expect(truncate({ text: "hi", maximumLength: 5 })).toBe("hi");
        expect(
            truncate({ text: "hello", maximumLength: 1, omission: "..." }),
        ).toBe(".");
        expect(
            truncate({ text: "abcdef", maximumLength: 4, location: "start" }),
        ).toBe("…def");
        expect(
            truncate({
                text: "abcdef",
                maximumLength: 4,
                location: "middle",
            }),
        ).toBe("ab…f");
        expect(truncate({ text: `${family}ab`, maximumLength: 2 })).toBe(
            `${family}…`,
        );
        expect(truncate({ text: "hello", maximumLength: 0 })).toBe("");
        expect(truncate({ text: "", maximumLength: 8 })).toBe("");
        expect(truncate({ text: "👨‍👩‍👧", maximumLength: 8 })).toBe("👨‍👩‍👧");
        expect(truncate({ text: "e\u0301", maximumLength: 8 })).toBe("e\u0301");
        expect(truncate({ text: "مرحبا", maximumLength: 8 })).toBe("مرحبا");
        expect(truncate({ text: "你好", maximumLength: 8 })).toBe("你好");
        expect(
            truncate({
                text: "😀ab",
                maximumLength: 2,
                unit: "codePoint",
            }),
        ).toBe("😀…");
        expect(
            truncate({ text: "😀ab", maximumLength: 2, unit: "codeUnit" }),
        ).toBe("\uD83D…");
        expect(truncate({ text: "a\r\nbcd", maximumLength: 3 })).toBe("a\r\n…");
        expect(truncate({ text: "\uD800abc", maximumLength: 2 })).toBe(
            "\uD800…",
        );
    });

    it("keeps a word that ends exactly at the cut", () => {
        const cut = (text: string, maximumLength: number): string =>
            truncate({ text, maximumLength, separator: " " });

        expect(cut("hello world foo", 12)).toBe("hello world…");
        expect(cut("hello world foo", 11)).toBe("hello…");
        expect(cut("hello worlds", 11)).toBe("hello…");
        expect(cut("ab \u0301cd", 3)).toBe("ab…");
    });

    it("cuts at the last match for a separator", () => {
        expect(
            truncate({
                text: "hello big world",
                maximumLength: 11,
                omission: "...",
                separator: " ",
            }),
        ).toBe("hello...");
        expect(
            truncate({
                text: "hello big world",
                maximumLength: 11,
                omission: "...",
                separator: ",",
            }),
        ).toBe("hello bi...");
        expect(
            truncate({
                text: "ab e\u0301cd efgh",
                maximumLength: 9,
                separator: "\u0301",
            }),
        ).toBe("ab e\u0301cd e…");
        expect(
            truncate({
                text: "ab e\u0301cd efgh",
                maximumLength: 9,
                separator: " ",
            }),
        ).toBe("ab e\u0301cd…");
        expect(
            truncate({
                text: "hello world",
                maximumLength: 8,
                separator: "",
            }),
        ).toBe("hello w…");
        expect(
            truncate({
                text: "hello world",
                maximumLength: 8,
                separator: "h",
            }),
        ).toBe("hello w…");
        expect(
            truncate({
                text: "e\u0301xyz more",
                maximumLength: 6,
                separator: "e",
            }),
        ).toBe("e\u0301xyz …");
        expect(
            truncate({
                text: "aa\r\nbb cc",
                maximumLength: 7,
                separator: "\n",
            }),
        ).toBe("aa\r…");
        expect(
            truncate({
                text: "a\r\nb c",
                maximumLength: 4,
                separator: " ",
            }),
        ).toBe("a\r\nb…");
    });

    it.each([
        ["/averyveryverylongsegment", "/", "/averyver…"],
        [" helloworld", " ", " hellowor…"],
    ])(
        "keeps text when %j starts with the separator",
        (text, separator, out) => {
            expect(truncate({ text, maximumLength: 10, separator })).toBe(out);
        },
    );

    it("clamps a negative, fractional or NaN length", () => {
        expect(truncate({ text: "hello", maximumLength: -1 })).toBe("");
        expect(truncate({ text: "hello", maximumLength: 2.9 })).toBe("h…");
        expect(truncate({ text: "hello", maximumLength: Number.NaN })).toBe("");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello world", maximumLength: 8 });
        expect(truncate(input)).toBe("hello w…");
        expect(input).toEqual({ text: "hello world", maximumLength: 8 });
    });

    it("finishes a long input quickly", () => {
        const text = `${"a".repeat(50_000)} ${"b".repeat(50_000)}`;
        const started = Date.now();
        truncate({ text, maximumLength: 20, separator: " " });
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("keeps the cut when the separator is empty", () => {
        expect(
            truncate({
                text: ">.\u0301abc",
                maximumLength: 3,
                unit: "codeUnit",
                separator: "",
            }),
        ).toBe(">.\u2026");
    });
});
