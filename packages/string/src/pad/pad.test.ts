import { describe, expect, it } from "vitest";
import { maximumGeneratedLength } from "../constants/limits.constant.js";
import { pad } from "./pad.js";

describe("pad", () => {
    it("pads to columns of a fixed-width font", () => {
        const toWidth = (
            text: string,
            align: "start" | "end" | "center",
            padString = " ",
        ) => pad({ text, maximumLength: 6, align, padString, unit: "column" });

        expect(toWidth("你好", "center")).toBe(" 你好 ");
        expect(toWidth("你好", "start")).toBe("  你好");
        expect(toWidth("\u001b[31mred\u001b[0m", "end")).toBe(
            "\u001b[31mred\u001b[0m   ",
        );
        expect(toWidth("abcdefg", "end")).toBe("abcdefg");
        expect(toWidth("abc", "end", "あ")).toBe("abcあ");
        expect(toWidth("a", "end", "-=")).toBe("a-=-=-");
        expect(toWidth("a", "end", "")).toBe("a");
        expect(toWidth("a", "end", "\u0301")).toBe("a");
        const long = pad({
            text: "a",
            maximumLength: Infinity,
            unit: "column",
        });
        expect(long).toHaveLength(maximumGeneratedLength + 1);
    });

    it.each(["start", "center", "end"] as const)(
        "adds at most 1,000,000 code units of column padding at %s",
        (align) => {
            for (const padString of [
                " ",
                "漢a",
                "a\u0301",
                "\u001b[1m-\u001b[0m",
            ]) {
                for (const maximumLength of [1_500_003, 1e9]) {
                    const padded = pad({
                        text: "a",
                        maximumLength,
                        padString,
                        align,
                        unit: "column",
                    });

                    expect(padded.length - 1).toBeLessThanOrEqual(
                        maximumGeneratedLength,
                    );
                }
            }
        },
    );

    it("pads and leaves long strings unchanged", () => {
        expect(pad({ text: "a", maximumLength: 3 })).toBe(" a ");
        expect(pad({ text: "abcd", maximumLength: 3 })).toBe("abcd");
        expect(pad({ text: "a", maximumLength: 4, align: "start" })).toBe(
            "   a",
        );
        expect(
            pad({ text: "a", maximumLength: 4, align: "end", padString: "." }),
        ).toBe("a...");
        expect(
            pad({
                text: "a",
                maximumLength: 4,
                align: "center",
                padString: "xy",
            }),
        ).toBe("xayx");
        expect(pad({ text: "", maximumLength: 3 })).toBe("   ");
        expect(pad({ text: "👨‍👩‍👧", maximumLength: 3 })).toBe(" 👨‍👩‍👧 ");
        expect(pad({ text: "e\u0301", maximumLength: 3 })).toBe(" e\u0301 ");
        expect(pad({ text: "مرحبا", maximumLength: 3 })).toBe("مرحبا");
        expect(pad({ text: "你好", maximumLength: 3 })).toBe("你好 ");
        expect(pad({ text: "a", maximumLength: 3, padString: "" })).toBe("a");
        expect(pad({ text: "😀", maximumLength: 3, unit: "codePoint" })).toBe(
            " 😀 ",
        );
        expect(pad({ text: "a", maximumLength: 3, unit: "codeUnit" })).toBe(
            " a ",
        );
        expect(pad({ text: "a\r\n", maximumLength: 4 })).toBe(" a\r\n ");
        expect(pad({ text: "\uD800", maximumLength: 3 })).toBe(" \uD800 ");
    });

    it("clamps a negative, fractional or NaN length", () => {
        expect(pad({ text: "a", maximumLength: -1 })).toBe("a");
        expect(pad({ text: "a", maximumLength: 2.9 })).toBe("a ");
        expect(pad({ text: "a", maximumLength: Number.NaN })).toBe("a");
    });

    it("never cuts the text when the padding reaches the bound", () => {
        const text = "a".repeat(800_000) + "END";
        const padded = pad({ text, maximumLength: 3_000_000 });
        expect(padded.length).toBe(text.length + maximumGeneratedLength);
        expect(padded.includes(text)).toBe(true);
        expect(pad({ text: "ab", maximumLength: 5, align: "start" })).toBe(
            "   ab",
        );
    });

    it("clamps generated padding to the length bound", () => {
        expect(
            pad({ text: "", maximumLength: maximumGeneratedLength + 50 })
                .length,
        ).toBe(maximumGeneratedLength);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a", maximumLength: 3 });
        expect(pad(input)).toBe(" a ");
        expect(input).toEqual({ text: "a", maximumLength: 3 });
    });

    it("finishes a long request quickly", () => {
        const started = Date.now();
        pad({ text: "a".repeat(1000), maximumLength: 2000 });
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("keeps the ANSI codes of a cut padString whole", () => {
        expect(
            pad({
                text: "abc",
                maximumLength: 6,
                padString: "\u001b[2m-=\u001b[0m",
                unit: "column",
            }),
        ).toBe("\u001b[2m-\u001b[0mabc\u001b[2m-=\u001b[0m");
    });
});
