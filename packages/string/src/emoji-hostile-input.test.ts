import { describe, expect, it } from "vitest";
import * as emojiTopic from "./topics/emoji.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
    "😀".repeat(hostileLength / 2),
    "👩\u200D".repeat(Math.floor(hostileLength / 3)),
    "🇮".repeat(hostileLength / 2),
    `a${"\u0301".repeat(hostileLength)}`,
    ":wave::skin-tone-2:".repeat(5000),
];

/** The argument of an export that does not take the text itself. */
const argumentBuilders: Record<string, (text: string) => unknown> = {
    listEmojis: () => ({}),
    searchEmojis: (text) => ({ query: text }),
    setEmojiSkinTone: (text) => ({ emoji: text, tone: "dark" }),
};

const functionNames = Object.entries(emojiTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                emojiTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const argument = argumentBuilders[name]?.(text) ?? text;
                const started = performance.now();
                expect(() => call(argument)).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});
