import { describe, expect, it } from "vitest";
import * as diffPackage from "./topics/diff.topic.js";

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
];

const functionNames = Object.entries(diffPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

/** Patch strings of about 100,000 characters, with the text they are for. */
const hostilePatches: [text: string, patch: string][] = [
    ["a\n".repeat(7000), "@@ -1 +1 @@\n-a\n+b\n".repeat(7000)],
    ["a\n", "--- a\n".repeat(17_000)],
    [
        "a\n",
        `@@ -1,9000 +1,9000 @@\n${"-a b\n".repeat(9000)}${"+a c\n".repeat(9000)}`,
    ],
    ["a\n", `diff --git ${"c/ w/".repeat(20_000)}`],
    ["a\n", `Binary files ${"a and ".repeat(17_000)}b differ`],
    ["a\n", `@@ -1 +1 @@\n${"+a\n".repeat(33_000)}`],
];

describe("hostile input", () => {
    it.each(hostilePatches)(
        "reads and applies large patch %#",
        (text, patch) => {
            const started = performance.now();
            const files = diffPackage.parseUnifiedDiff(patch);
            files.forEach(diffPackage.getUnifiedDiffRows);
            diffPackage.stringifyUnifiedDiff(files);
            diffPackage.applyUnifiedDiff({ text, patch });
            diffPackage.revertUnifiedDiff({ text, patch });
            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        },
    );

    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                diffPackage as unknown as Record<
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
    if (name === "applyTextEdits") {
        const half = text.slice(0, text.length / 2);
        return {
            text,
            edits: [
                { oldText: `${half}b`, newText: "b" },
                { oldText: half, newText: "b", replaceAll: true },
            ],
        };
    }
    if (name === "applyV4aDiff") {
        return { text, diff: `@@ ${text}\n-${text}\n+b\n` };
    }
    if (name === "diffText") return { first: text, second: change(text) };
    if (name === "formatUnifiedDiff") {
        return { first: text, second: `${text}b` };
    }
    if (name === "getUnifiedDiffRows") {
        return diffPackage.parseUnifiedDiff(
            `@@ -1 +1 @@\n-${text}\n+${text}b\n`,
        )[0];
    }
    if (name === "getDiffRows") {
        return { first: text, second: `${text}b`, ignoreWhitespace: true };
    }
    if (name === "stringifyUnifiedDiff") {
        return diffPackage.parseUnifiedDiff(
            `diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@ ${text}\n-${text}\n+${text}b\n`,
        );
    }
    if (name === "applyUnifiedDiff" || name === "revertUnifiedDiff") {
        return {
            text,
            patch: "--- first\n+++ second\n@@ -1 +1 @@\n-a\n+b\n",
        };
    }

    return text;
}

/** `text` with an inserted part after every 1,000 characters. */
function change(text: string): string {
    return `b${text.replaceAll(/[^]{1000}/gu, "$& b ")}`;
}
