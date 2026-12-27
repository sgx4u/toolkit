import { describe, expect, it } from "vitest";
import * as globPackage from "./topics/glob.topic.js";
import { createGlobMatcher, matchesGlob } from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells that apart from a
 * linear call on a slow machine that also measures coverage.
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
    "@(".repeat(hostileLength / 2),
    `${"!(".repeat(25_000)}${")".repeat(25_000)}`,
    "[[:".repeat(Math.floor(hostileLength / 3)),
    "{1..9}".repeat(Math.floor(hostileLength / 6)),
    "{1..1}".repeat(Math.floor(hostileLength / 6)),
    "@(a)".repeat(hostileLength / 4),
    `!(b)${"@(a)".repeat(7_000)}`,
    "./".repeat(hostileLength / 2),
    "!".repeat(hostileLength),
];

const functionNames = Object.entries(globPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                globPackage as unknown as Record<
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

describe("hostile pattern", () => {
    const cases: [pattern: string, path: string][] = [
        ...hostileTexts.map((text): [string, string] => [text, "aaaaaaaaaaa"]),
        [`{1..64}${"!(a)".repeat(8)}`, "a".repeat(41)],
        ["+(σ|ς)b", `${"σ".repeat(40)}!`],
        ["*(µ|μ)b", `${"µ".repeat(40)}!`],
        ["+(k|K)b", `${"k".repeat(40)}!`],
    ];

    it("finishes matchesGlob and a matcher in time", () => {
        for (const [pattern, path] of cases) {
            for (const ignoreCase of [false, true]) {
                const started = performance.now();
                matchesGlob({ path, pattern, ignoreCase });
                const matches = createGlobMatcher({ pattern, ignoreCase });
                matches(path);
                matches(path);
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        }
    }, 60_000);
});

describe("hostile path", () => {
    const paths = [
        "a".repeat(hostileLength),
        "a/".repeat(hostileLength / 2),
        Array.from({ length: hostileLength }, (_, index) =>
            String.fromCharCode(0x100 + index),
        ).join(""),
        Array.from({ length: hostileLength }, (_, index) =>
            (index * 2_654_435_761) % 7 < 3 ? "a" : "b",
        ).join(""),
    ];

    it.each([
        "**/*.ts",
        "*a??????????????????",
        "{**/*a*,!(b)}",
        "!(*.a)b",
        "+(a|b)c",
        "**/a/**/a/**/a/**/b",
    ])(
        "finishes a matcher of %j on long paths in time",
        (pattern) => {
            const matches = createGlobMatcher(pattern);
            for (const path of paths) {
                const started = performance.now();
                matches(path);
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
        60_000,
    );
});

/** Builds a typed argument that carries `text` for `name`. */
function argumentFor(name: string, text: string): unknown {
    if (name === "matchesGlob") return { path: text, pattern: "*" };

    return text;
}
