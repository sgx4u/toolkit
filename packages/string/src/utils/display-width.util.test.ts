import { describe, expect, it } from "vitest";
import {
    measureDisplayWidth,
    splitDisplayPieces,
} from "./display-width.util.js";

describe("display width", () => {
    it("measures ASCII, wide characters, emoji and ignorables", () => {
        expect(measureDisplayWidth("a")).toBe(1);
        expect(measureDisplayWidth("\t")).toBe(0);
        expect(measureDisplayWidth("あ")).toBe(2);
        expect(measureDisplayWidth("Ａ")).toBe(2);
        expect(measureDisplayWidth("ｱ")).toBe(1);
        expect(measureDisplayWidth("👨‍👩‍👧‍👦")).toBe(2);
        expect(measureDisplayWidth("🇺🇸")).toBe(2);
        expect(measureDisplayWidth("e\u0301")).toBe(1);
        expect(measureDisplayWidth("❤")).toBe(1);
        expect(measureDisplayWidth("❤\ufe0f")).toBe(2);
        expect(measureDisplayWidth("\u1112\u1161\u11ab")).toBe(2);
        expect(measureDisplayWidth("\u001b[31mred\u001b[0m")).toBe(3);
        expect(measureDisplayWidth("\u001b[31mred\u001b[0m", true)).toBe(12);
        expect(measureDisplayWidth("\uD800")).toBe(1);
        expect(measureDisplayWidth("\u00AD")).toBe(0);
        expect(measureDisplayWidth("\uD7B0")).toBe(0);
        expect(measureDisplayWidth("\uFE0F")).toBe(0);
        expect(measureDisplayWidth("a\uFE0F")).toBe(1);
        expect(measureDisplayWidth("漢")).toBe(2);
    });

    it("splits pieces with their widths", () => {
        expect(splitDisplayPieces("aあ").map((piece) => piece.width)).toEqual([
            1, 2,
        ]);
    });
});
