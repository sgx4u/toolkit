import { describe, expect, it } from "vitest";
import * as unicodeTopic from "./topics/unicode.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    "\u200B".repeat(hostileLength),
    "\u200D".repeat(hostileLength),
    "\u{1F600}\u200D".repeat(hostileLength / 3),
    "\u{1F600}\uFE0F".repeat(hostileLength / 3),
    "\u0628\u200C".repeat(hostileLength / 2),
    "\u0915\u094D\u200D".repeat(hostileLength / 3),
    "\uFE0F".repeat(hostileLength),
    "a\u{E01EF}\u{E01EF}".repeat(hostileLength / 5),
    "\u{E0041}".repeat(hostileLength / 2),
    "\u{1F3F4}\u{E0067}\u{E0062}".repeat(hostileLength / 6),
    `a${"\u0301\u0316".repeat(hostileLength / 2)}`,
    `a${"\u0301\u200B\u0316".repeat(hostileLength / 3)}`,
    "\uFDFA".repeat(hostileLength),
    // Not marks, but their prototypes are.
    "\uFF9F\u{10EF4}".repeat(hostileLength / 3),
    "\u309C\u{1D127}".repeat(hostileLength / 3),
    Array.from({ length: hostileLength }, (_, code) =>
        String.fromCodePoint(code),
    ).join(""),
];

const functionNames = Object.entries(unicodeTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                unicodeTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                expect(() => call(argumentFor(name, text))).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});

/** Builds a typed argument that carries `text` for `name`. */
function argumentFor(name: string, text: string): unknown {
    if (name === "areConfusable") return { first: text, second: text };

    return text;
}
