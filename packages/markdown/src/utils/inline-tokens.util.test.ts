import { describe, expect, it } from "vitest";
import {
    decodeMarkdown,
    findLastCodeFences,
    readAutolink,
    readCodeSpan,
    readEntity,
    readHtmlInline,
    readLabel,
} from "./inline-tokens.util.js";

describe("readAutolink", () => {
    it.each([
        ["<https://a.b/c> d", "https://a.b/c", 15],
        ["<a+b.c-d:>", "a+b.c-d:", 10],
        ["<a.b_c@x-y.co>", "mailto:a.b_c@x-y.co", 14],
        [`<a@${"b".repeat(63)}>`, `mailto:a@${"b".repeat(63)}`, 67],
    ])("reads %j", (text, url, next) => {
        expect(readAutolink(text, 0)).toEqual({
            url,
            text: url.replace("mailto:", ""),
            next,
        });
    });

    it.each([
        "<a:b>",
        `<${"a".repeat(33)}:b>`,
        "<https://a b>",
        "<https://a\u0001b>",
        "<https://a<b>",
        "<https://a",
        "<a@b_c>",
        "<a@-b>",
        "<a@b-.co>",
        "<a@b..co>",
        "<a@b@c>",
        `<a@${"b".repeat(64)}>`,
    ])("reads none in %j", (text) => {
        expect(readAutolink(text, 0)).toBeUndefined();
    });
});

describe("readHtmlInline", () => {
    it.each([
        "<b>",
        "<br/>",
        "</b\n>",
        "<a-1 x _y:z.w='>' u=\">\"\n v = w />",
        "<!-->",
        "<!-- a <!-- b -->",
        "<?a > ?>",
        "<!DOCTYPE html>",
        "<![CDATA[a > ]]>",
    ])("reads the whole of %j", (html) => {
        expect(readHtmlInline(`x${html}y`, 1, new Map())).toBe(html.length + 1);
    });

    it.each([
        "<",
        "< b>",
        "<1>",
        "<b",
        "</b x>",
        "<b x=>",
        "<b x='>",
        '<b x="a"y>',
        "<!-- a",
        "<!1>",
        "<b\u00a0x>",
    ])("reads none in %j", (text) => {
        expect(readHtmlInline(text, 0, new Map())).toBeUndefined();
    });

    it("finds a marker after a search from a later place", () => {
        const text = "<!-- a --> <!-- b -->";
        const searches = new Map();

        expect(readHtmlInline(text, 11, searches)).toBe(21);
        expect(readHtmlInline(text, 0, searches)).toBe(10);
    });
});

describe("readCodeSpan", () => {
    it.each([
        ["`a` b", "a", 3],
        ["`` ` ``", "`", 7],
        ["`a\nb`", "a b", 5],
        ["` `", " ", 3],
        ["`a``b`", "a``b", 6],
        ["``a`", undefined, 2],
    ])("reads %j", (text, content, end) => {
        const fences = findLastCodeFences(text);

        expect(readCodeSpan(text, 0, fences)).toEqual({ content, end });
    });
});

describe("readLabel", () => {
    it("reads at most 999 characters and no bare bracket", () => {
        const label = "a".repeat(999);

        expect(readLabel(`[${label}]`, 0)).toEqual({ text: label, next: 1001 });
        expect(readLabel(`[${label}a]`, 0)).toBeUndefined();
        expect(readLabel("[a\\]]", 0)?.text).toBe("a\\]");
        expect(readLabel("[a[b]", 0)).toBeUndefined();
        expect(readLabel("a", 0)).toBeUndefined();
    });
});

describe("decodeMarkdown", () => {
    it("decodes escapes and whole character references", () => {
        expect(decodeMarkdown("a\\_b \\c &amp; &#65;&#x42; \\&amp;")).toBe(
            "a_b \\c & AB &amp;",
        );
        expect(decodeMarkdown("&notit; &nope; &semi; &amp")).toBe(
            "&notit; &nope; ; &amp",
        );
        expect(readEntity("a&copy;", 1)).toEqual({ value: "©", next: 7 });
        expect(readEntity("a&copy;", 0)).toBeUndefined();
    });
});
