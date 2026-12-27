import { describe, expect, it } from "vitest";
import * as passwordPackage from "./topics/password.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells that apart from a
 * linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

// Text that costs the most: many signs that stand for two letters, parts
// that repeat, digits that read as dates and keys beside each other.
const hostileTexts = [
    "a",
    "1|7",
    "p@55w0rd!",
    "11/11/1987",
    "qwertyuiop",
    "abcabd",
    "Aa1! ",
    "\u{1f600}e\u0301",
].map((part) => part.repeat(Math.ceil(hostileLength / part.length)));

const functionNames = Object.entries(passwordPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                passwordPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                expect(() => call(text)).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );

    it("getPasswordStrength finishes with long user inputs", () => {
        const marks = `a${"\u0316\u0301".repeat(hostileLength / 2)}`;
        const started = performance.now();
        passwordPackage.getPasswordStrength({
            text: "abc",
            userInputs: [marks, ...hostileTexts],
        });
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });
});
