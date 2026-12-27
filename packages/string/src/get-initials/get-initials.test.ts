import { describe, expect, it } from "vitest";
import { getInitials } from "./get-initials.js";

describe("getInitials", () => {
    it("matches every example", () => {
        expect(getInitials("Mary Jane Watson")).toBe("MJ");
        expect(
            getInitials({ text: "Mary Jane Watson", maximumLength: 3 }),
        ).toBe("MJW");
        expect(getInitials({ text: "istanbul", locale: "tr" })).toBe("İ");
    });

    it("takes the first grapheme of each word", () => {
        expect(getInitials({ text: "mary jane", locale: "en" })).toBe("MJ");
        expect(getInitials({ text: "istanbul", locale: "en" })).toBe("I");
        expect(getInitials("")).toBe("");
    });

    it.each([
        { input: "Jean-Luc Picard", expected: "JL" },
        { input: "Ronald McDonald", expected: "RM" },
        { input: "O'Brien", expected: "O" },
        { input: '"Mary" (Jane)', expected: "MJ" },
        { input: "--", expected: "" },
    ])("splits $input on whitespace and dashes only", ({ input, expected }) => {
        expect(getInitials(input)).toBe(expected);
    });

    it("clamps maximumLength", () => {
        expect(
            getInitials({ text: "Mary Jane Watson", maximumLength: -1 }),
        ).toBe("");
        expect(
            getInitials({ text: "Mary Jane Watson", maximumLength: 2.5 }),
        ).toBe("MJ");
        expect(
            getInitials({
                text: "Mary Jane Watson",
                maximumLength: Number.NaN,
            }),
        ).toBe("");
        expect(
            getInitials({ text: "Mary Jane Watson", maximumLength: 0 }),
        ).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(getInitials("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(getInitials("e\u0301")).toBe("E\u0301");
        expect(getInitials("Mary\r\nJane")).toBe("MJ");
        expect(getInitials("\uD800abc")).toBe("\uD800");
        expect(getInitials("مرحبا")).toBe("م");
        expect(getInitials("你好")).toBe("你");
    });

    it("ignores a malformed locale", () => {
        expect(getInitials({ text: "istanbul", locale: "en_US" })).toBe("I");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "Mary Jane Watson",
            maximumLength: 2,
            locale: "en",
        });

        expect(getInitials(input)).toBe("MJ");
        expect(input).toEqual({
            text: "Mary Jane Watson",
            maximumLength: 2,
            locale: "en",
        });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = `${"A ".repeat(50_000)}${"-".repeat(10_000)}`;
        const started = Date.now();
        expect(getInitials(hostile)).toBe("AA");
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
