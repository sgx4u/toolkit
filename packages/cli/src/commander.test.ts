import { describe, expect, it } from "vitest";
import { formatCommandHelp, parseCommandLine } from "./index.js";
import type { CommandLineDefinitionType } from "./index.js";

/**
 * Cases ported from the tests of commander.js,
 * https://github.com/tj/commander.js (`negatives`, `options.choices`,
 * `options.env`, `options.mandatory`, `command.nested` and `command.alias`),
 * under the MIT licence:
 *
 * Copyright (c) 2011 TJ Holowaychuk <tj@vision-media.ca>
 *
 * Permission is hereby granted, free of charge, to any person obtaining
 * a copy of this software and associated documentation files (the
 * 'Software'), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to
 * the following conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
 * IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
 * CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
 * TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 *
 * Not ported, because this package has no such thing: optional option values,
 * list options that take several words, digit short names, events, custom
 * parsers, stored option values and default commands.
 */

const program = {
    name: "test",
    options: {
        optional: { type: "string", short: "o" },
        colour: { type: "string", choices: ["red", "blue"] },
    },
    positionals: { value: { type: "string" } },
} as const satisfies CommandLineDefinitionType;

function read(
    words: string[],
    definition: CommandLineDefinitionType = program,
) {
    return parseCommandLine({ arguments: words, definition });
}

describe("negative numbers", () => {
    const words: [string, boolean][] = [
        ["-.1", true],
        ["-123", true],
        ["-123.45", true],
        ["-1e3", true],
        ["-1e+3", true],
        ["-1e-3", true],
        ["-1.2e3", true],
        ["-1.2e+3", true],
        ["-1.2e-3", true],
        ["-1E3", true],
        ["-1E+3", true],
        ["-1E-3", true],
        ["-1.2E3", true],
        // Differs: commander refuses the three below, which start like a
        // negative number.
        ["-1e-3.0", true],
        ["-1x", true],
        ["-0x1234", true],
        ["-0", true],
        ["1", true],
        ["", true],
        ["--1 ", false],
        ["-x-1 ", false],
    ];

    it.each(words)("%j is taken: %s", (word, isTaken) => {
        for (const args of [["-o", word], ["--optional", word], [word]]) {
            expect(read(args).success).toBe(isTaken);
        }
    });
});

describe("choices", () => {
    it("sets a value that is a choice and refuses another", () => {
        expect(read(["--colour", "red"])).toMatchObject({
            options: { colour: "red" },
        });
        expect(read(["--colour", "orange"])).toMatchObject({
            code: "invalidValue",
            reason: '--colour must be one of "red", "blue", received "orange"',
        });
    });
});

describe("environment", () => {
    const definition = {
        name: "test",
        options: {
            foo: { type: "string", environmentVariable: "BAR" },
            def: {
                type: "string",
                environmentVariable: "BAR",
                default: "default",
            },
            on: { type: "boolean", environmentVariable: "ON" },
        },
        commands: {
            one: {},
            two: {
                options: {
                    two: { type: "string", environmentVariable: "TWO" },
                },
            },
        },
    } as const satisfies CommandLineDefinitionType;

    const cases: [string[], Record<string, string>, object][] = [
        [[], {}, { foo: undefined, def: "default", on: false }],
        [[], { BAR: "env" }, { foo: "env", def: "env" }],
        [["--foo", "cli", "--def", "cli"], { BAR: "env" }, { foo: "cli" }],
        // Differs: commander takes any text, even "0", as true.
        [[], { ON: "0" }, { on: false }],
        [[], { ON: "yes" }, { on: true }],
        [["--no-on"], { ON: "yes" }, { on: false }],
        [["one"], { TWO: "env" }, {}],
    ];

    it.each(cases)("%j with %j", (words, environment, options) => {
        const result = parseCommandLine({
            arguments: words,
            definition,
            environment,
        });

        expect(result).toMatchObject({ success: true, options });
    });
});

describe("required options", () => {
    const definition = {
        name: "test",
        options: { cheese: { type: "string", required: true } },
        commands: {
            sub: { options: { subby: { type: "string", required: true } } },
            sub2: {},
        },
    } as const satisfies CommandLineDefinitionType;

    const cases: [string[], object][] = [
        [["--cheese", "blue"], { success: true }],
        [["--cheese", "blue", "sub2"], { success: true }],
        [["--cheese", "blue", "sub", "--subby", "x"], { success: true }],
        [[], { code: "missingOption", reason: "--cheese is required" }],
        [["sub2"], { code: "missingOption" }],
        [["--cheese", "blue", "sub"], { reason: "--subby is required" }],
        [["--help"], { request: "help" }],
        [["sub", "--help"], { request: "help", command: "sub" }],
    ];

    it.each(cases)("%j", (words, expected) => {
        expect(read(words, definition)).toMatchObject(expected);
    });

    it("takes a required value from a default or the environment", () => {
        const result = parseCommandLine({
            arguments: [],
            definition: {
                name: "test",
                options: {
                    cheese: {
                        type: "string",
                        required: true,
                        default: "default",
                    },
                    port: {
                        type: "string",
                        required: true,
                        environmentVariable: "FOO",
                    },
                },
            },
            environment: { FOO: "bar" },
        });

        expect(result).toMatchObject({
            options: { cheese: "default", port: "bar" },
        });
    });
});

describe("nested commands and aliases", () => {
    const definition = {
        name: "test",
        commands: {
            sub1: { commands: { sub2: {} } },
            list: { aliases: ["ls", "dir"] },
        },
    } as const satisfies CommandLineDefinitionType;

    it.each([
        [["sub1", "sub2"], "sub1 sub2"],
        [["list"], "list"],
        [["ls"], "list"],
        [["dir"], "list"],
    ])("%j runs %s", (words, command) => {
        expect(read(words, definition)).toMatchObject({ command });
    });

    it("shows the aliases in the help", () => {
        expect(formatCommandHelp({ definition })).toContain("list, ls, dir");
    });

    it("refuses an alias equal to the name", () => {
        expect(() =>
            read([], {
                name: "test",
                commands: { fail: { aliases: ["fail"] } },
            }),
        ).toThrow(RangeError);
    });
});
