import { describe, expect, it } from "vitest";
import * as shellTopic from "./topics/shell.topic.js";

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
    "a;".repeat(hostileLength / 2),
    "a\n".repeat(hostileLength / 2),
    "a=".repeat(hostileLength / 2),
    "{,".repeat(hostileLength / 2),
    "$'\\xc3\\xa9'".repeat(Math.floor(hostileLength / 11)),
    `$'${"\\n\\x41".repeat(hostileLength / 6)}'`,
    '"$a'.repeat(Math.floor(hostileLength / 3)),
];

describe("hostile input", () => {
    it.each(Object.entries(shellTopic))(
        "%s finishes a 100,000 character hostile input",
        (_name, call) => {
            for (const text of hostileTexts) {
                const started = performance.now();
                expect(() => call(text)).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});
