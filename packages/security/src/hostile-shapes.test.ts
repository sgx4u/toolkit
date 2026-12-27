import { describe, expect, it } from "vitest";
import { secretPatterns } from "./data/secret-patterns.data.js";
import { builtInShapes } from "./utils/detector.util.js";

/**
 * Every expression of the package on inputs made from its own source: its
 * literal pieces and the first character of each of its classes, repeated to
 * 100,000 characters. A run that can start again inside itself then takes
 * quadratic time and goes over the limit.
 */

const timeLimitMs = 2000;
const hostileLength = 100_000;
const expressions = [
    ...secretPatterns.map((pattern) => pattern.expression),
    ...builtInShapes,
];

describe("hostile input for every expression", () => {
    it.each(expressions.map((expression) => [expression.source, expression]))(
        "%s is linear",
        (_, expression) => {
            for (const text of listHostileTexts(expression.source)) {
                const started = performance.now();
                for (const _match of text.matchAll(expression));
                expect(
                    performance.now() - started,
                    text.slice(0, 40),
                ).toBeLessThan(timeLimitMs);
            }
        },
        120_000,
    );
});

/** The repeated inputs for one expression. */
function listHostileTexts(source: string): string[] {
    // The start boundary and the other lookarounds consume nothing.
    const consumed = source.replace(
        /\(\?<?[!=](?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g,
        "",
    );
    const classStarts = [...consumed.matchAll(/\[\^?(\\?.)/g)].map(
        (match) =>
            ({ "\\d": "1", "\\w": "a", "\\s": " " })[match[1]!] ??
            match[1]!.slice(-1),
    );
    const literals = consumed
        .replace(
            /\[(?:\\.|[^\]\\])*\]|\{[\d,]*\}|\\[bdswpDSWP](?:\{[^}]*\})?/g,
            "|",
        )
        .replace(/\(\?:/g, "|")
        .replace(/\\(.)/g, "$1")
        .split(/[|()?*+^$]+/)
        .filter((piece) => piece !== "");
    const pieces = new Set([
        ...literals,
        ...classStarts,
        literals.join(""),
        `${literals[0] ?? ""}${classStarts[0] ?? ""}`,
    ]);

    return [...pieces]
        .filter((piece) => piece !== "")
        .flatMap((piece) =>
            [piece, `-${piece}`, ` ${piece}`, `.${piece}`, `%41${piece}`].map(
                (unit) => unit.repeat(Math.ceil(hostileLength / unit.length)),
            ),
        );
}
