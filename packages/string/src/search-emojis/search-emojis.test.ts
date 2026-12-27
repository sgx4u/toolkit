import { describe, expect, it } from "vitest";
import { searchEmojis } from "./search-emojis.js";

/** The emoji of the matches of `query`. */
function find(query: string, limit?: number): string[] {
    const options = limit === undefined ? { query } : { query, limit };

    return searchEmojis(options).map((match) => match.emoji);
}

describe("searchEmojis", () => {
    it("puts the exact shortcode first and ignores colons", () => {
        expect(find("smile", 1)).toEqual(["😄"]);
        expect(find(":smile:", 1)).toEqual(["😄"]);
        expect(find(":+1", 1)).toEqual(["👍"]);
        expect(find("-1", 1)).toEqual(["👎"]);
        expect(find(":smi")).toContain("😄");
    });

    it("takes the query alone", () => {
        expect(searchEmojis("smile")).toEqual(searchEmojis({ query: "smile" }));
        expect(searchEmojis("red heart")[0]?.emoji).toBe("❤️");
        expect(searchEmojis("")).toEqual([]);
    });

    it("finds by name, keyword and words in any order", () => {
        expect(find("grinning face", 1)).toEqual(["😀"]);
        expect(find("lol")).toContain("😂");
        expect(find("heart red")).toContain("❤️");
        expect(find("Red_Heart", 1)).toEqual(["❤️"]);
        expect(find("pinata", 1)).toEqual(["🪅"]);
        expect(find("india")).toContain("🇮🇳");
    });

    it("ranks the kinds of match, then keeps the order of Unicode", () => {
        // exact shortcode, then exact name
        expect(find("camel")).toEqual(["🐫", "🐪"]);
        // exact name, then exact keyword
        expect(find("scorpio")).toEqual(["♏", "🦂"]);
        // shortcode, exact keywords and words of the name, words of a keyword
        expect(find("sweat")).toEqual([
            "😓",
            "😅",
            "😰",
            "😥",
            "💦",
            "💧",
            "🥵",
        ]);
        // a word of the name counts as the keyword it is
        expect(find("hand", 5)).toContain("👋");
        // among equal matches the order of Unicode
        expect(find("crying").slice(4)).toEqual(["😭", "😩", "😿"]);
        // words of the name before words of a keyword
        expect(find("chin").slice(1, 6)).toEqual([
            "🇨🇳",
            "🇭🇰",
            "🇲🇴",
            "👲",
            "🤏",
        ]);
        // words of a keyword before a shortcode that contains the query
        expect(find("poo").slice(3)).toEqual(["👙", "🪠", "🥣", "🥄"]);
    });

    it("reads a query of 200 characters but no longer one", () => {
        expect(find("smile ".padEnd(200))).toContain("😄");
        expect(find("smile ".padEnd(201))).toEqual([]);
    });

    it("returns the name and the shortcodes", () => {
        expect(searchEmojis({ query: "thumbsup" })[0]).toEqual({
            emoji: "👍",
            name: "thumbs up",
            shortcodes: ["+1", "thumbsup"],
            version: 0.6,
        });
    });

    it("gives each match its own list of shortcodes", () => {
        searchEmojis({ query: "thumbsup" })[0]!.shortcodes.push("changed");
        expect(searchEmojis({ query: "thumbsup" })[0]!.shortcodes).toEqual([
            "+1",
            "thumbsup",
        ]);
    });

    it("leaves skin tones out", () => {
        expect(find("waving hand")).toEqual(["👋"]);
    });

    it("returns nothing for an empty or unmatched query", () => {
        for (const query of [
            "",
            "  ",
            ":",
            "::",
            "qqqqzz",
            "(",
            "smile ".repeat(34),
        ]) {
            expect(find(query)).toEqual([]);
        }
    });

    it("limits the matches", () => {
        expect(find("face", 3)).toHaveLength(3);
        expect(find("face", 0)).toEqual([]);
        expect(find("face", -1)).toEqual([]);
        expect(find("face", Number.NaN)).toEqual([]);
        expect(find("face").length).toBeGreaterThan(50);
    });

    it("leaves out emoji of a later version before it limits", () => {
        const isOld = (match: { version: number }): boolean =>
            match.version <= 14;
        const all = searchEmojis({ query: "heart" });
        expect(all.map((match) => match.emoji)).toContain("🩷");
        expect(all.every(isOld)).toBe(false);
        expect(
            searchEmojis({ query: "heart", limit: 9, maximumVersion: 14 }),
        ).toEqual(all.filter(isOld).slice(0, 9));
    });

    it("finds a keyword that has punctuation", () => {
        expect(find("wi-fi", 1)).toEqual(["🛜"]);
        expect(find("3:30", 1)).toEqual(["🕞"]);
        expect(find("man's")).toContain("👞");
        expect(find("man's", 1)).toEqual(find("man’s", 1));
        expect(find("?")).toContain("❓");
        expect(find("#$")).toEqual([]);
    });

    it("reads accents, spaces around the query and spaces for underscores", () => {
        const plain = searchEmojis({ query: "pinata" });

        expect(plain[0]?.name).toBe("piñata");
        expect(searchEmojis({ query: " piñata " })).toEqual(plain);
        expect(searchEmojis({ query: "thumbs up" })[0]?.emoji).toBe("👍");
    });
});
