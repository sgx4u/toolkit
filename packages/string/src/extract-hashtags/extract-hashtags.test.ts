import { describe, expect, it } from "vitest";
import { extractHashtags } from "./extract-hashtags.js";

describe("extractHashtags", () => {
    it("finds hashtags", () => {
        expect(extractHashtags("#Hello #2")).toEqual(["#Hello", "#2"]);
        expect(extractHashtags("none")).toEqual([]);
        expect(extractHashtags("")).toEqual([]);
        expect(extractHashtags("#cafe\u0301 ok")).toEqual(["#cafe\u0301"]);
        expect(extractHashtags("x #日本 y")).toEqual(["#日本"]);
        expect(extractHashtags("#snake_case!")).toEqual(["#snake_case"]);
        expect(extractHashtags("##tag")).toEqual([]);
        expect(extractHashtags("👨‍👩‍👧")).toEqual([]);
        expect(extractHashtags("#\uD800")).toEqual([]);
        expect(extractHashtags("#😀")).toEqual([]);
        expect(extractHashtags("#a😀")).toEqual(["#a"]);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(extractHashtags("#".repeat(100_000))).toEqual([]);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("extractHashtags and addresses", () => {
    it("reads none inside a URL", () => {
        expect(extractHashtags("https://x.com/docs#install #go")).toEqual([
            "#go",
        ]);
    });
});

describe("extractHashtags after other text", () => {
    it("starts no hashtag inside a word or a reference", () => {
        expect(
            extractHashtags("a#b page.html#top &#39; C# cafe\u0301#x"),
        ).toEqual([]);
        expect(extractHashtags("#one#two 今日は#天気 (#a)")).toEqual([
            "#one",
            "#two",
            "#天気",
            "#a",
        ]);
    });

    it("does not take a keycap emoji for a hashtag", () => {
        expect(extractHashtags("#️⃣ #⃣ #️⃣1 #ok")).toEqual(["#ok"]);
        expect(extractHashtags("#e\u0301te")).toEqual(["#e\u0301te"]);
    });
});
