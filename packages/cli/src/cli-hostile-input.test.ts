import { describe, expect, it } from "vitest";
import { parseCommandLine } from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 arguments, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const definition = {
    name: "x",
    options: {
        all: { type: "count", short: "a" },
        tag: { type: "string", multiple: true },
        one: { type: "string" },
    },
    positionals: { rest: { type: "string", multiple: true } },
    commands: { go: {} },
} as const;

/** `count` copies of one word. */
function repeat(word: string, count = hostileLength): string[] {
    return new Array<string>(count).fill(word);
}

describe("hostile input", () => {
    it.each<[string, string[]]>([
        ["positionals", repeat("a")],
        ["list values", repeat("--tag=a")],
        ["a repeated option", repeat("--one=a")],
        ["unknown options", repeat("--zzz")],
        ["unknown short options", repeat("-z")],
        ["missing values", repeat("--one")],
        ["one long bundle", [`-${"a".repeat(hostileLength)}`]],
        ["one long unknown option", [`--${"a".repeat(hostileLength)}`]],
        ["one long command word", ["g".repeat(hostileLength)]],
        ["one long unknown letter word", [`-z${"o".repeat(hostileLength)}`]],
        ["__proto__", ["--__proto__=x", "--constructor", "--toString=1"]],
        ["escape codes", [`--\u001b[31m${"\u001b".repeat(hostileLength)}`]],
    ])("reads %s in time", (_title, words) => {
        const started = performance.now();
        expect(() =>
            parseCommandLine({ arguments: words, definition }),
        ).not.toThrow();
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });

    it("reads many bad values of a long list of choices in time", () => {
        const choices = Array.from({ length: 2000 }, (_, at) => `c${at}`);
        const started = performance.now();
        parseCommandLine({
            arguments: repeat("--c=z", 50_000),
            definition: {
                name: "x",
                options: { c: { type: "string", multiple: true, choices } },
            },
        });
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });

    it("keeps __proto__ away from the objects it returns", () => {
        expect(
            parseCommandLine({ arguments: ["--__proto__=x"], definition }),
        ).toMatchObject({ code: "unknownOption" });
        expect(Object.prototype).not.toHaveProperty("x");
    });
});
