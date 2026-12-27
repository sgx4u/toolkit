import { describe, expect, it } from "vitest";
import * as languagePackage from "./index.js";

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
    "a of ".repeat(hostileLength / 5),
    "a-".repeat(hostileLength / 2),
    "a_".repeat(hostileLength / 2),
    "a's ".repeat(hostileLength / 4),
    "a(s)".repeat(hostileLength / 4),
    "A.".repeat(hostileLength / 2),
    "e\u0301".repeat(hostileLength / 2),
    `a${"\u0316\u0301".repeat(hostileLength / 2)}`,
    "a*cd ".repeat(20_000),
    "one thousand ".repeat(Math.floor(hostileLength / 13)),
];

const functionNames = Object.entries(languagePackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                languagePackage as unknown as Record<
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
    if (name === "getOrdinal" || name === "spellNumber") return 1;
    if (name === "formatCount" || name === "pluralize") {
        return { text, count: 2 };
    }
    if (name === "soundsAlike") return { first: text, second: text };

    if (name === "spellCurrency") return { amount: 1, currency: text };

    return text;
}
