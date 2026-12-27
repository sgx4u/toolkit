import { describe, expect, it } from "vitest";
import * as gitPackage from "./topics/git.topic.js";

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
    "a/".repeat(hostileLength / 2),
    "[[:".repeat(Math.floor(hostileLength / 3)),
    "*\n".repeat(hostileLength / 2),
    "**/".repeat(Math.floor(hostileLength / 3)),
    `git@${"a.".repeat(hostileLength / 2)}`,
];

/** The arguments of the exports that do not take the text alone. */
const hostileArguments: Record<string, (text: string) => unknown[]> = {
    createGitWebLink: (text) => [
        { url: text, provider: "github" },
        {
            url: "git@github.com:a/b.git",
            target: { kind: "file", reference: text, path: text },
        },
    ],
    parseGitWebLink: (text) => [
        { url: text, provider: "github" },
        { url: `https://gitlab.com/${text}` },
        {
            url: `https://github.com/o/r/blob/${text}#L${text}`,
            references: [text],
        },
    ],
    isGitIgnored: (text) => [
        { path: text, rules: "*.log\nbuild/\n/src/**/x" },
        { path: "src/a.ts", rules: text },
    ],
};

const functionNames = Object.entries(gitPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                gitPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const list = hostileArguments[name]?.(text) ?? [text];
                for (const argument of list) {
                    const started = performance.now();
                    expect(() => call(argument)).not.toThrow();
                    expect(performance.now() - started).toBeLessThan(
                        timeLimitMs,
                    );
                }
            }
        },
    );
});
