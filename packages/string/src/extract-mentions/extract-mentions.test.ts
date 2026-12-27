import { describe, expect, it } from "vitest";
import { extractMentions } from "./extract-mentions.js";

describe("extractMentions", () => {
    it("finds mentions and skips an email local part", () => {
        expect(extractMentions("hi @ada and @bob")).toEqual(["@ada", "@bob"]);
        expect(extractMentions("none")).toEqual([]);
        expect(extractMentions("")).toEqual([]);
        expect(extractMentions("hi @jose\u0301!")).toEqual(["@jose\u0301"]);
        expect(extractMentions("e\u0301@ada")).toEqual([]);
        expect(extractMentions("user@example.com")).toEqual([]);
        expect(extractMentions("👨‍👩‍👧")).toEqual([]);
        expect(extractMentions("@\uD800")).toEqual([]);
        expect(extractMentions("@😀")).toEqual([]);
        expect(extractMentions("😀@ada")).toEqual(["@ada"]);
        expect(extractMentions("@ada😀")).toEqual(["@ada"]);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(extractMentions("@".repeat(100_000))).toEqual([]);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("extractMentions and addresses", () => {
    it("reads none inside a URL", () => {
        expect(extractMentions("https://medium.com/@ada/post @bo")).toEqual([
            "@bo",
        ]);
    });

    it.each([
        "こんにちは@ada",
        "ユーザー@ada",
        "田@ada",
        "\u{20BB7}@ada",
        "你好@ada。",
        "안녕@ada.",
        "ㄅ@ada",
    ])("finds the mention written against the words of %j", (text) => {
        expect(extractMentions(text)).toEqual(["@ada"]);
    });

    it.each([
        "張三@example.com",
        "山田@my-company.co.jp",
        "홍길동@example.com",
        "привет@ada",
        "สวัสดี@ada",
        "\u{1D44E}@ada",
        "田a@ada",
        "田1@ada",
        "田_@ada",
    ])("finds none in %j, which may be an email address", (text) => {
        expect(extractMentions(text)).toEqual([]);
    });

    it("starts no mention with a mark", () => {
        expect(extractMentions("@\uFE0F @\u0301a @e\u0301va")).toEqual([
            "@e\u0301va",
        ]);
    });
});
