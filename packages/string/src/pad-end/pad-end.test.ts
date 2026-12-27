import { describe, expect, it } from "vitest";
import { padEnd } from "./pad-end.js";

describe("padEnd", () => {
    it("pads one side", () => {
        expect(padEnd({ text: "a", maximumLength: 3 })).toBe("a  ");
        expect(padEnd({ text: "abcd", maximumLength: 2 })).toBe("abcd");
        expect(padEnd({ text: "", maximumLength: 3 })).toBe("   ");
        expect(padEnd({ text: "👨‍👩‍👧", maximumLength: 3 })).toBe("👨‍👩‍👧  ");
        expect(padEnd({ text: "e\u0301", maximumLength: 3 })).toBe("e\u0301  ");
        expect(padEnd({ text: "مرحبا", maximumLength: 3 })).toBe("مرحبا");
        expect(padEnd({ text: "你好", maximumLength: 3 })).toBe("你好 ");
        expect(padEnd({ text: "a", maximumLength: 3, padString: "" })).toBe(
            "a",
        );
        expect(
            padEnd({ text: "😀", maximumLength: 2, unit: "codePoint" }),
        ).toBe("😀 ");
        expect(padEnd({ text: "a", maximumLength: 3, unit: "codeUnit" })).toBe(
            "a  ",
        );
        expect(padEnd({ text: "a\r\n", maximumLength: 4 })).toBe("a\r\n  ");
        expect(padEnd({ text: "\uD800", maximumLength: 3 })).toBe("\uD800  ");
        expect(padEnd({ text: "a", maximumLength: 2 ** 31 }).length).toBe(
            1_000_001,
        );
    });

    it("clamps a negative, fractional or NaN length", () => {
        expect(padEnd({ text: "a", maximumLength: -1 })).toBe("a");
        expect(padEnd({ text: "a", maximumLength: 2.9 })).toBe("a ");
        expect(padEnd({ text: "a", maximumLength: Number.NaN })).toBe("a");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a", maximumLength: 3 });
        expect(padEnd(input)).toBe("a  ");
        expect(input).toEqual({ text: "a", maximumLength: 3 });
    });

    it("keeps the ANSI codes of a cut padString whole", () => {
        const link = "\u001b]8;;https://a.com\u001b\\-=\u001b]8;;\u001b\\";
        expect(
            padEnd({
                text: "a",
                maximumLength: 2,
                padString: link,
                unit: "column",
            }),
        ).toBe("a\u001b]8;;https://a.com\u001b\\-\u001b]8;;\u001b\\");
    });
});
