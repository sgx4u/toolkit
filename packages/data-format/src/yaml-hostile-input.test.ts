import { describe, expect, it } from "vitest";
import { formatYaml, parseYamlDocuments } from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

/** Short pieces that are repeated up to the hostile length. */
const pieces = [
    "a",
    "[",
    "{",
    ",",
    ": ",
    "- ",
    "? ",
    "#",
    " #",
    "&a ",
    "*a ",
    "!",
    "|",
    ">",
    '"',
    "'",
    "\\",
    "\n",
    " ",
    "\t",
    "---\n",
    "a:\n",
    "\n\n ",
    "[a,",
    "{a: ",
    "a\n ",
    "#\n",
];

const texts = [
    ...pieces.map((piece) =>
        piece.repeat(Math.ceil(hostileLength / piece.length)),
    ),
    `a: |\n${" \n".repeat(hostileLength / 2)} x`,
    `a: "${"\n".repeat(hostileLength)}x"`,
    `a: x${"\n ".repeat(hostileLength / 2)}y`,
    `a: &a [1]\nb: [${"*a,".repeat(hostileLength / 3)}]`,
    `a: &a ${"x".repeat(hostileLength)}\nb: [${"*a,".repeat(100)}]`,
    Array.from({ length: 1000 }, (_, i) => `${" ".repeat(i)}a:`).join("\n"),
];

describe("hostile input", () => {
    it.each(texts.map((text) => [text.slice(0, 12), text]))(
        "reads or refuses %j in time",
        (_start, text) => {
            for (const source of [text, `a: ${text}`, `[${text}`]) {
                const started = performance.now();
                expect(() =>
                    parseYamlDocuments({ text: source, hasMergeKeys: true }),
                ).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );

    it.each([
        ["\n".repeat(hostileLength) + "x"],
        ["a\n".repeat(hostileLength / 2)],
        ["a ".repeat(hostileLength / 2)],
        [new Array<string>(20_000).fill("b\nc")],
    ])("writes a large value in time", (value) => {
        const started = performance.now();

        expect(formatYaml(value)).toBeDefined();
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });
});
