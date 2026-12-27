import { describe, expect, it } from "vitest";
import { formatCreditCardNumber } from "../format-credit-card-number/format-credit-card-number.js";
import { formatIban } from "../format-iban/format-iban.js";
import { getFormattedCaret } from "./get-formatted-caret.js";

const isDigit = (character: string): boolean => /\d/.test(character);

describe("getFormattedCaret", () => {
    it("keeps the caret beside the same character", () => {
        const text = "4242424242";
        const formatted = formatCreditCardNumber(text)!;
        const at = (caret: number): number =>
            getFormattedCaret({ text, caret, formatted });

        expect(at(0)).toBe(0);
        expect(at(3)).toBe(3);
        expect(at(4)).toBe(4);
        expect(at(5)).toBe(6);
        expect(at(10)).toBe(formatted.length);
    });

    it("goes before a separator the formatter added", () => {
        expect(
            getFormattedCaret({
                text: "GB82WEST",
                caret: 4,
                formatted: formatIban("GB82WEST")!,
            }),
        ).toBe(4);
        expect(
            getFormattedCaret({
                text: "5551234",
                caret: 3,
                formatted: "(555) 123-4",
            }),
        ).toBe(4);
    });

    it("stays at the end when typing at the end", () => {
        expect(
            getFormattedCaret({ text: "1234", caret: 4, formatted: "123-4" }),
        ).toBe(5);
    });

    it("never goes past the end when characters are dropped", () => {
        expect(
            getFormattedCaret({ text: "abc1", caret: 3, formatted: "1" }),
        ).toBe(1);
        expect(
            getFormattedCaret({
                text: "1a23",
                caret: 3,
                formatted: "123",
                isKept: isDigit,
            }),
        ).toBe(2);
        expect(getFormattedCaret({ text: "a", caret: 9, formatted: "" })).toBe(
            0,
        );
    });

    it("never splits a surrogate pair or a grapheme", () => {
        const formatted = "𝐀-e\u0301-b";
        const text = "𝐀e\u0301b";
        const at = (caret: number): number =>
            getFormattedCaret({ text, caret, formatted });

        expect(at(1)).toBe(0);
        expect(at(2)).toBe(2);
        expect(at(3)).toBe(2);
        expect(at(4)).toBe(5);
    });

    it("reads a caret that is no whole position as a count", () => {
        const arguments_ = { text: "12", formatted: "1-2" };
        expect(getFormattedCaret({ ...arguments_, caret: -1 })).toBe(0);
        expect(getFormattedCaret({ ...arguments_, caret: Number.NaN })).toBe(0);
        expect(getFormattedCaret({ ...arguments_, caret: 1.9 })).toBe(1);
    });
});
