import { describe, expect, it } from "vitest";
import { padStart } from "./pad-start.js";

describe("padStart", () => {
    it("pads one side", () => {
        expect(padStart({ text: "a", maximumLength: 3 })).toBe("  a");
        expect(padStart({ text: "abcd", maximumLength: 2 })).toBe("abcd");
        expect(padStart({ text: "", maximumLength: 3 })).toBe("   ");
        expect(padStart({ text: "👨‍👩‍👧", maximumLength: 3 })).toBe("  👨‍👩‍👧");
        expect(padStart({ text: "e\u0301", maximumLength: 3 })).toBe(
            "  e\u0301",
        );
        expect(padStart({ text: "مرحبا", maximumLength: 3 })).toBe("مرحبا");
        expect(padStart({ text: "你好", maximumLength: 3 })).toBe(" 你好");
        expect(padStart({ text: "a", maximumLength: 3, padString: "" })).toBe(
            "a",
        );
        expect(
            padStart({ text: "😀", maximumLength: 2, unit: "codePoint" }),
        ).toBe(" 😀");
        expect(
            padStart({ text: "a", maximumLength: 3, unit: "codeUnit" }),
        ).toBe("  a");
        expect(padStart({ text: "a\r\n", maximumLength: 4 })).toBe("  a\r\n");
        expect(padStart({ text: "\uD800", maximumLength: 3 })).toBe("  \uD800");
    });

    it("clamps a negative, fractional or NaN length", () => {
        expect(padStart({ text: "a", maximumLength: -1 })).toBe("a");
        expect(padStart({ text: "a", maximumLength: 2.9 })).toBe(" a");
        expect(padStart({ text: "a", maximumLength: Number.NaN })).toBe("a");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a", maximumLength: 3 });
        expect(padStart(input)).toBe("  a");
        expect(input).toEqual({ text: "a", maximumLength: 3 });
    });

    it("keeps the ANSI codes of a cut padString whole", () => {
        const padded = padStart({
            text: "abc",
            maximumLength: 6,
            padString: "\u001b[2m-=\u001b[0m",
            unit: "column",
        });
        expect(padded).toBe("\u001b[2m-=\u001b[0m\u001b[2m-\u001b[0mabc");
    });
});
