import { describe, expect, it } from "vitest";
import { parseCommandLine } from "./index.js";
import type { CommandDefinitionType } from "./index.js";

/**
 * Cases ported from `test/parallel/test-parse-args.mjs` of Node.js,
 * https://github.com/nodejs/node, under the MIT licence:
 *
 * Copyright Node.js contributors. All rights reserved.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a
 * copy of this software and associated documentation files (the "Software"),
 * to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense,
 * and/or sell copies of the Software, and to permit persons to whom the
 * Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
 * DEALINGS IN THE SOFTWARE.
 *
 * Not ported, because this package has no such thing: the `strict: false` and
 * token cases, the runtime checks of the option definitions that TypeScript
 * makes here, and reading `process.argv`.
 */

type OptionsType = NonNullable<CommandDefinitionType["options"]>;

/** Reads `words` with `options` and any number of positionals. */
function read(words: string[], options: OptionsType = {}, allow = true) {
    return parseCommandLine({
        arguments: words,
        definition: {
            name: "node",
            options,
            ...(allow
                ? { positionals: { rest: { type: "string", multiple: true } } }
                : {}),
        },
    });
}

const flag = { type: "boolean" } as const;
const text = { type: "string" } as const;
const list = { type: "string", multiple: true } as const;
const rf: OptionsType = {
    r: { type: "boolean", short: "r" },
    f: { type: "boolean", short: "f" },
};

/** Title, words, options, expected values, expected positionals. */
const runs: [string, string[], OptionsType, object, string[]][] = [
    [
        "string short with value",
        ["-f", "bar"],
        { f: { ...text, short: "f" } },
        { f: "bar" },
        [],
    ],
    [
        "short used as flag sets the long name",
        ["-f"],
        { foo: { ...flag, short: "f" } },
        { foo: true },
        [],
    ],
    [
        "short of a string option with value",
        ["-f", "bar"],
        { foo: { ...text, short: "f" } },
        { foo: "bar" },
        [],
    ],
    [
        "short group is several short options",
        ["-rf"],
        rf,
        { r: true, f: true },
        [],
    ],
    [
        "short group does not take the next word",
        ["-rf", "foo"],
        rf,
        { r: true, f: true },
        ["foo"],
    ],
    [
        "last of a group takes the next word",
        ["-rvf", "foo"],
        { r: rf.r!, v: { ...flag, short: "v" }, f: { ...text, short: "f" } },
        { r: true, v: true, f: "foo" },
        [],
    ],
    [
        "short groups with long options",
        ["-rf", "--foo", "foo"],
        { ...rf, foo: text },
        { r: true, f: true, foo: "foo" },
        [],
    ],
    [
        "short group with an alias",
        ["-rf"],
        { remove: { ...flag, short: "r" }, f: { ...flag, short: "f" } },
        { remove: true, f: true },
        [],
    ],
    [
        "short followed by its value",
        ["-fFILE"],
        { foo: { ...text, short: "f" } },
        { foo: "FILE" },
        [],
    ],
    [
        "all after -- is positional",
        ["--", "barepositionals", "mopositionals"],
        {},
        {},
        ["barepositionals", "mopositionals"],
    ],
    [
        "flags are true",
        ["--foo", "--bar"],
        { foo: flag, bar: flag },
        { foo: true, bar: true },
        [],
    ],
    ["value after =", ["--so=wat"], { so: text }, { so: "wat" }, []],
    ["a single dash is positional", ["-"], {}, {}, ["-"]],
    [
        "value that holds =",
        ["--so=wat=bing"],
        { so: text },
        { so: "wat=bing" },
        [],
    ],
    ["first value of a list", ["--foo=a"], { foo: list }, { foo: ["a"] }, []],
    [
        "both values of a list",
        ["--foo=a", "--foo", "b"],
        { foo: list },
        { foo: ["a", "b"] },
        [],
    ],
    // Differs: Node gives `[true, true]`; a repeated boolean is one boolean.
    [
        "a repeated boolean is the last one",
        ["--foo", "--foo"],
        { foo: flag },
        { foo: true },
        [],
    ],
    [
        "option before positional",
        ["--foo=bar", "baz"],
        { foo: text },
        { foo: "bar" },
        ["baz"],
    ],
    [
        "positional before option",
        ["baz", "--foo=bar"],
        { foo: text },
        { foo: "bar" },
        ["baz"],
    ],
    [
        "-- alone is no positional",
        ["--foo", "--"],
        { foo: flag },
        { foo: true },
        [],
    ],
    [
        "--toString is an ordinary name",
        ["--toString"],
        { toString: flag },
        { toString: true },
        [],
    ],
    [
        "plain text as a value",
        ["--with", "abc"],
        { with: text },
        { with: "abc" },
        [],
    ],
    ["- as a value", ["--with", "-"], { with: text }, { with: "-" }, []],
    // Differs: Node refuses `-1`; a negative number is a value.
    [
        "a negative number as a value",
        ["--with", "-1"],
        { with: text },
        { with: "-1" },
        [],
    ],
    [
        "an empty word as a value",
        ["--with", ""],
        { with: text },
        { with: "" },
        [],
    ],
    [
        "digits as a value",
        ["-w", "123"],
        { with: { ...text, short: "w" } },
        { with: "123" },
        [],
    ],
    [
        "an undefined default",
        [],
        { alpha: { type: "boolean" } },
        { alpha: false },
        [],
    ],
    [
        "a list replaces its default",
        ["--a", "c", "--a", "d"],
        {
            a: { ...list, default: ["a", "b"] },
            b: { ...list, default: [] },
            c: { ...list, default: ["a", "b"] },
        },
        { a: ["c", "d"], b: [], c: ["a", "b"] },
        [],
    ],
    [
        "defaults are in the result",
        [],
        {
            a: { ...text, default: "HELLO" },
            b: { ...flag, default: false },
            c: { ...flag, default: true },
        },
        { a: "HELLO", b: false, c: true },
        [],
    ],
    [
        "arguments win over defaults",
        ["--a", "WORLD", "--b", "-c"],
        {
            a: { ...text, default: "HELLO" },
            b: { ...flag, default: false },
            c: { ...flag, short: "c", default: true },
        },
        { a: "WORLD", b: true, c: true },
        [],
    ],
    [
        "--no- turns a boolean off",
        ["--no-alpha"],
        { alpha: flag },
        { alpha: false },
        [],
    ],
    [
        "--no- over a true default",
        ["--no-alpha"],
        { alpha: { ...flag, default: true } },
        { alpha: false },
        [],
    ],
    [
        "--no- over a false default",
        ["--no-alpha"],
        { alpha: { ...flag, default: false } },
        { alpha: false },
        [],
    ],
    // Differs: Node gives `[false, true, false]` for a list of booleans.
    [
        "the last of the two forms wins, off",
        ["--no-alpha", "--alpha", "--no-alpha"],
        { alpha: flag },
        { alpha: false },
        [],
    ],
    [
        "the last of the two forms wins, on",
        ["--no-alpha", "--alpha"],
        { alpha: flag },
        { alpha: true },
        [],
    ],
];

/** Title, words, options, expected code, whether positionals are taken. */
const failures: [string, string[], OptionsType, string, boolean][] = [
    // Differs: Node keeps the last value.
    [
        "a single option given twice",
        ["--foo=a", "--foo", "b"],
        { foo: text },
        "repeatedOption",
        true,
    ],
    ["extra leading dashes", ["---triple"], {}, "unknownOption", true],
    [
        "a positional where none is taken",
        ["foo"],
        {},
        "unexpectedPositional",
        false,
    ],
    [
        "unknown long option",
        ["--foo", "--bar"],
        { foo: flag },
        "unknownOption",
        true,
    ],
    [
        "unknown short option",
        ["--foo", "-b"],
        { foo: flag },
        "unknownOption",
        true,
    ],
    [
        "unknown letter in a group",
        ["-bar"],
        { b: { ...flag, short: "b" }, a: { ...flag, short: "a" } },
        "unknownOption",
        true,
    ],
    [
        "unknown option with a value",
        ["--foo", "--bar=baz"],
        { foo: flag },
        "unknownOption",
        true,
    ],
    [
        "unexpected positional",
        ["foo"],
        { foo: flag },
        "unexpectedPositional",
        false,
    ],
    [
        "unexpected positional after --",
        ["--", "foo"],
        { foo: flag },
        "unexpectedPositional",
        false,
    ],
    [
        "string option without a value",
        ["--foo"],
        { foo: text },
        "missingValue",
        true,
    ],
    [
        "boolean option with a value",
        ["--foo=bar"],
        { foo: flag },
        "unexpectedValue",
        true,
    ],
    ["-- as a value", ["--with", "--"], { with: text }, "missingValue", true],
    [
        "a short option as a value",
        ["--with", "-a"],
        { with: text },
        "missingValue",
        true,
    ],
    [
        "a long option as a value",
        ["--with", "--foo"],
        { with: text },
        "missingValue",
        true,
    ],
    [
        "--no- of a string option",
        ["--no-alpha", "value"],
        { alpha: text },
        "unknownOption",
        true,
    ],
];

describe("Node.js parseArgs cases", () => {
    it.each(runs)("%s", (_title, words, options, values, positionals) => {
        expect(read(words, options)).toMatchObject({
            success: true,
            options: values,
            positionals: { rest: positionals },
        });
    });

    it.each(failures)("%s", (_title, words, options, code, allow) => {
        expect(read(words, options, allow)).toMatchObject({
            success: false,
            code,
        });
    });

    it("says how to write a value that starts with a dash", () => {
        const options: OptionsType = { with: { ...text, short: "w" } };

        for (const words of [
            ["-w", "--foo"],
            ["--with", "--foo"],
        ]) {
            expect(read(words, options)).toMatchObject({
                reason: '--with needs a value. Write --with=--foo if "--foo" is the value',
            });
        }
    });

    it("refuses a short name longer than one letter", () => {
        expect(() => read([], { foo: { ...flag, short: "fo" } })).toThrow(
            RangeError,
        );
    });
});
