import { describe, expect, it } from "vitest";
import { formatToml, parseToml } from "./index.js";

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
    "a.",
    "[",
    "{",
    "[[a]]\n",
    "[a.b]\n",
    '"',
    "'",
    "\\",
    "_",
    "1",
    "1_",
    "#",
    "\n",
    "\r\n",
    " ",
    "\t",
    ",",
    "=",
    "a={",
    "a=[",
    "[1,",
    "#\n",
];

const texts = [
    ...pieces.map((piece) =>
        piece.repeat(Math.ceil(hostileLength / piece.length)),
    ),
    `"""${"a\n".repeat(hostileLength / 2)}`,
    `'''${"''a".repeat(hostileLength / 3)}`,
    `"""${'""a'.repeat(hostileLength / 3)}`,
    `"""\\${" ".repeat(hostileLength)}`,
    `"""${"\\\n".repeat(hostileLength / 2)}`,
    `"${"\\u0041".repeat(hostileLength / 6)}`,
    `${"1_".repeat(hostileLength / 2)}_`,
    `1.${"1".repeat(hostileLength)}e`,
    `1979-05-27T07:32:00.${"1".repeat(hostileLength)}`,
    `[1${"\n#".repeat(hostileLength / 2)}`,
    Array.from({ length: 20_000 }, (_, index) => `k${index}=1`).join("\n"),
    Array.from({ length: 10_000 }, (_, index) => `[k${index}.a]`).join("\n"),
];

describe("hostile input", () => {
    it.each(texts.map((text) => [text.slice(0, 12), text]))(
        "reads or refuses %j in time",
        (_start, text) => {
            for (const source of [text, `a = ${text}`, `[${text}`]) {
                const started = performance.now();
                expect(() => parseToml(source)).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );

    it("writes large and awkward values in time", () => {
        const branching: Record<string, unknown> = {};
        for (const key of ["a", "b", "c"]) branching[key] = branching;
        const values = [
            branching,
            { a: "\n".repeat(hostileLength) },
            { a: '"\n'.repeat(hostileLength / 2) },
            { a: new Array<string>(20_000).fill("b\nc") },
            {
                ["k".repeat(hostileLength)]: Object.fromEntries(
                    Array.from({ length: 2000 }, (_, i) => [`t${i}`, {}]),
                ),
            },
            {
                ["k".repeat(1000)]: Object.fromEntries(
                    Array.from({ length: 2000 }, (_, i) => [`t${i}`, {}]),
                ),
            },
        ];

        for (const value of values) {
            const started = performance.now();
            expect(() => formatToml(value)).not.toThrow();
            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        }
    });
});
