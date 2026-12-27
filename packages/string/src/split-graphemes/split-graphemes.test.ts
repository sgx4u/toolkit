import { describe, expect, it } from "vitest";
import { splitGraphemes } from "./split-graphemes.js";

describe("splitGraphemes", () => {
    it("keeps clusters together", () => {
        expect(splitGraphemes("")).toEqual([]);
        expect(splitGraphemes("a😀")).toEqual(["a", "😀"]);
        expect(splitGraphemes("👨‍👩‍👧‍👦")).toEqual(["👨‍👩‍👧‍👦"]);
        expect(splitGraphemes("🇺🇸")).toEqual(["🇺🇸"]);
        expect(splitGraphemes("👍🏽")).toEqual(["👍🏽"]);
        expect(splitGraphemes("e\u0301")).toEqual(["e\u0301"]);
        expect(splitGraphemes("가")).toEqual(["가"]);
        expect(splitGraphemes(" ")).toEqual([" "]);
        expect(splitGraphemes("क्ष")).toHaveLength(1);
        expect(splitGraphemes("\uD800")).toEqual(["\uD800"]);
        expect(splitGraphemes("👨‍👩‍👧")).toEqual(["👨‍👩‍👧"]);
        expect(splitGraphemes("مرحبا")).toEqual(["م", "ر", "ح", "ب", "ا"]);
        expect(splitGraphemes("你好")).toEqual(["你", "好"]);
        expect(splitGraphemes("a\r\nb")).toEqual(["a", "\r\n", "b"]);
    });

    it("returns a new array", () => {
        const first = splitGraphemes("ab");
        first.push("c");
        expect(splitGraphemes("ab")).toEqual(["a", "b"]);
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(splitGraphemes(text)).toHaveLength(100_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
