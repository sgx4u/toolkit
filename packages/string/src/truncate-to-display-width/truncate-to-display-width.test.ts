import { describe, expect, it } from "vitest";
import { getDisplayWidth } from "../get-display-width/get-display-width.js";
import { truncateToDisplayWidth } from "./truncate-to-display-width.js";

describe("truncateToDisplayWidth", () => {
    it("stays within the column budget", () => {
        const result = truncateToDisplayWidth({
            text: "hello world",
            maximumWidth: 6,
        });
        expect(getDisplayWidth(result)).toBeLessThanOrEqual(6);
        expect(truncateToDisplayWidth({ text: "hi", maximumWidth: 5 })).toBe(
            "hi",
        );
        expect(
            truncateToDisplayWidth({ text: "あいう", maximumWidth: 3 }),
        ).toBe("あ…");
        expect(
            truncateToDisplayWidth({
                text: "👋",
                maximumWidth: 1,
                omission: "",
            }),
        ).toBe("");
        expect(truncateToDisplayWidth({ text: "👋", maximumWidth: 1 })).toBe(
            "…",
        );
        expect(truncateToDisplayWidth({ text: "", maximumWidth: 4 })).toBe("");
        expect(truncateToDisplayWidth({ text: "👨‍👩‍👧", maximumWidth: 4 })).toBe(
            "👨‍👩‍👧",
        );
        expect(
            truncateToDisplayWidth({ text: "e\u0301", maximumWidth: 4 }),
        ).toBe("e\u0301");
        expect(truncateToDisplayWidth({ text: "مرحبا", maximumWidth: 4 })).toBe(
            "مرح…",
        );
        expect(truncateToDisplayWidth({ text: "你好", maximumWidth: 4 })).toBe(
            "你好",
        );
        expect(
            truncateToDisplayWidth({
                text: "\u001b[31mab\u001b[0m",
                maximumWidth: 2,
            }),
        ).toBe("\u001b[31mab\u001b[0m");
        expect(
            truncateToDisplayWidth({ text: "a\r\nb", maximumWidth: 4 }),
        ).toBe("a\r\nb");
        expect(
            truncateToDisplayWidth({ text: "\uD800ab", maximumWidth: 2 }),
        ).toBe("\uD800…");
    });

    it("cuts at each location", () => {
        expect(
            truncateToDisplayWidth({
                text: "hello world",
                maximumWidth: 8,
                omission: "…",
                location: "end",
            }),
        ).toBe("hello w…");
        expect(
            truncateToDisplayWidth({
                text: "hello world",
                maximumWidth: 8,
                omission: "…",
                location: "start",
            }),
        ).toBe("…o world");
        expect(
            truncateToDisplayWidth({
                text: "hello world",
                maximumWidth: 8,
                omission: "…",
                location: "middle",
            }),
        ).toBe("hell…rld");
        expect(
            truncateToDisplayWidth({
                text: "hello world",
                maximumWidth: 2,
                omission: "………",
            }),
        ).toBe("……");
    });

    it("clamps a negative, fractional or NaN width", () => {
        expect(
            truncateToDisplayWidth({ text: "hello", maximumWidth: -1 }),
        ).toBe("");
        expect(
            truncateToDisplayWidth({ text: "hello", maximumWidth: 2.9 }),
        ).toBe("h…");
        expect(
            truncateToDisplayWidth({
                text: "hello",
                maximumWidth: Number.NaN,
            }),
        ).toBe("");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hi", maximumWidth: 5 });
        expect(truncateToDisplayWidth(input)).toBe("hi");
        expect(input).toEqual({ text: "hi", maximumWidth: 5 });
    });

    it("finishes a long input quickly", () => {
        const text = "あ".repeat(100_000);
        const started = Date.now();
        truncateToDisplayWidth({ text, maximumWidth: 20 });
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        ["\u001b[31mhello\u001b[0m", "end", "\u001b[31mhel…\u001b[0m"],
        ["\u001b[31mhello\u001b[39m", "end", "\u001b[31mhel…\u001b[0m"],
        ["\u001b[31mhello\u001b[0m world", "middle", "\u001b[31mhe…\u001b[0md"],
        ["\u001b[31mhello", "end", "\u001b[31mhel…"],
        ["ab\u001b[0mcdef", "end", "ab\u001b[0mc…"],
        ["\u001b[2Jhello\u001b[0m", "end", "\u001b[2Jhel…"],
    ] as const)(
        "closes a style the cut left open in %j",
        (text, location, expected) => {
            expect(
                truncateToDisplayWidth({ text, maximumWidth: 4, location }),
            ).toBe(expected);
        },
    );

    it("adds no reset when no code is cut out", () => {
        expect(
            truncateToDisplayWidth({
                text: "\u001b[31mabcm",
                maximumWidth: 3,
            }),
        ).toBe("\u001b[31mab…");
    });
});

describe("truncateToDisplayWidth open codes", () => {
    it.each([
        [
            "\u001B[01;31m\u001B[Kfoobar\u001B[m\u001B[K baz",
            "\u001B[01;31m\u001B[Kfoo…\u001B[0m",
        ],
        [
            "\u001B[31mab\u001B[2Kcdef\u001B[0m",
            "\u001B[31mab\u001B[2Kc…\u001B[0m",
        ],
        [
            "\u001B]8;;https://a.dev\u0007abcdef\u001B]8;;\u0007",
            "\u001B]8;;https://a.dev\u0007abc…\u001B]8;;\u001B\\",
        ],
        [
            "\u001B]8;;https://a.dev\u0007a\u001B]8;;\u0007bcdef",
            "\u001B]8;;https://a.dev\u0007a\u001B]8;;\u0007bc…",
        ],
    ])("ends what the cut leaves open in %j", (text, expected) => {
        expect(truncateToDisplayWidth({ text, maximumWidth: 4 })).toBe(
            expected,
        );
    });
});

describe("truncateToDisplayWidth codes started in the cut part", () => {
    const link = "\u001B]8;;https://a.dev\u0007";
    const end = "\u001B]8;;\u0007";

    it.each([
        ["\u001B[31mhello world\u001B[0m", "start", "…\u001B[31mrld\u001B[0m"],
        ["\u001B[31mab\u001B[0mcdefgh", "start", "…fgh"],
        [`${link}abcdefgh${end}`, "start", `…${link}fgh${end}`],
        ["\u001B[31mabcd\u001B[0mefgh", "middle", "\u001B[31mab…\u001B[0mh"],
        ["abcd\u001B[31mefgh\u001B[0m", "middle", "ab…\u001B[31mh\u001B[0m"],
    ] as const)("starts them again in %j at %s", (text, location, expected) => {
        expect(
            truncateToDisplayWidth({ text, maximumWidth: 4, location }),
        ).toBe(expected);
    });

    it("ends the style of an omission that is cut", () => {
        expect(
            truncateToDisplayWidth({
                text: "hello",
                maximumWidth: 2,
                omission: "\u001b[2m...\u001b[0m",
            }),
        ).toBe("\u001b[2m..\u001b[0m");
    });
});
