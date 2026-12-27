import { describe, expect, it } from "vitest";
import { extractEmojis } from "./extract-emojis.js";

describe("extractEmojis", () => {
    it("lists emoji graphemes in order", () => {
        expect(extractEmojis("a😀b🇺🇸")).toEqual(["😀", "🇺🇸"]);
        expect(extractEmojis("none")).toEqual([]);
        expect(extractEmojis("© 1 # *")).toEqual([]);
        expect(extractEmojis("1️⃣")).toEqual(["1️⃣"]);
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(extractEmojis(`${"a".repeat(100_000)}😀`)).toEqual(["😀"]);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
