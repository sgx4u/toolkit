import { describe, expect, it } from "vitest";
import * as cliTopic from "./topics/cli.topic.js";

/**
 * The input sweep: every export is called with the awkward values its types
 * allow from a user: the words, the environment, the command and the width.
 * Arguments are frozen, so a mutation fails too. A call may only return,
 * except that a command the definition does not have is a `RangeError`.
 *
 * A definition is written by the developer and throws a `RangeError` when it
 * is wrong, so the sweep uses one good definition.
 */

/** Freezes a value and everything inside it. */
function freezeDeeply<Value>(value: Value): Value {
    if (typeof value === "object" && value !== null) {
        Object.values(value).forEach(freezeDeeply);
        Object.freeze(value);
    }

    return value;
}

const definition = freezeDeeply({
    name: "x",
    version: { text: "1", short: "v" },
    options: {
        text: { type: "string", short: "t", environmentVariable: "TEXT" },
        size: { type: "number", integer: true, environmentVariable: "SIZE" },
        list: { type: "string", multiple: true, default: ["a"] },
        on: { type: "boolean", environmentVariable: "ON" },
        level: { type: "count", short: "l" },
    },
    positionals: { rest: { type: "string", multiple: true } },
    commands: { go: {} },
} as const);

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "--__proto__=1",
    "--constructor",
    "-",
    "--",
    "---",
    "-=",
    "--=",
    "-t",
    "-t=",
    "--text",
    "--size=1e999",
    "--no-",
    "--no-on",
    "-l".repeat(100),
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
    "go",
    "-1",
];

describe("input sweep", () => {
    it("knows every export", () => {
        expect(Object.keys(cliTopic).sort()).toEqual([
            "formatCommandHelp",
            "parseCommandLine",
        ]);
    });

    it("parseCommandLine only returns", () => {
        for (const first of awkwardTexts) {
            for (const second of awkwardTexts) {
                const environment = Object.freeze({
                    TEXT: second,
                    SIZE: first,
                    ON: second,
                });
                expect(() =>
                    cliTopic.parseCommandLine({
                        arguments: Object.freeze([first, second]),
                        definition,
                        environment,
                    }),
                ).not.toThrow();
            }
        }
    });

    it("formatCommandHelp returns or refuses any command", () => {
        for (const command of awkwardTexts) {
            try {
                cliTopic.formatCommandHelp({ definition, command });
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
            }
        }
    });

    it("formatCommandHelp only returns for any width", () => {
        for (const width of [0, -0, -1, 1.5, 40, 1e308, Number.NaN, Infinity]) {
            expect(() =>
                cliTopic.formatCommandHelp({ definition, width }),
            ).not.toThrow();
        }
    });
});
