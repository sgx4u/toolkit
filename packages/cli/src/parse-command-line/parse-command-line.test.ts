import { describe, expect, expectTypeOf, it } from "vitest";
import { parseCommandLine } from "../index.js";
import type {
    CommandLineDefinitionType,
    CommandLineResultType,
    CommandPathType,
} from "../index.js";

const definition = {
    name: "codemap",
    version: { text: "1.0.0", short: "v" },
    options: {
        config: { type: "string", default: "codemap.config.json" },
        verbose: { type: "count", short: "V" },
    },
    commands: {
        outline: {
            options: {
                depth: { type: "number", integer: true, minimum: 1 },
                json: { type: "boolean" },
            },
            positionals: { targets: { type: "string", multiple: true } },
        },
        remote: {
            aliases: ["r"],
            commands: {
                add: {
                    options: {
                        tag: { type: "string", short: "t", multiple: true },
                    },
                    positionals: {
                        name: { type: "string", required: true },
                        port: { type: "number", default: 22 },
                    },
                },
            },
        },
    },
} as const satisfies CommandLineDefinitionType;

function read(words: string[], environment?: Record<string, string>) {
    return parseCommandLine({
        arguments: words,
        definition,
        ...(environment && { environment }),
    });
}

/** The reason of a refused command line. */
function reasonOf(words: string[], given: CommandLineDefinitionType): string {
    const result = parseCommandLine({ arguments: words, definition: given });
    return result.success ? "" : result.reason;
}

describe("parseCommandLine", () => {
    it("reads the example of a run", () => {
        expect(
            read(["outline", "src", "--depth=2", "--config", "a.json"]),
        ).toEqual({
            success: true,
            request: "run",
            command: "outline",
            options: {
                config: "a.json",
                verbose: 0,
                depth: 2,
                json: false,
            },
            positionals: { targets: ["src"] },
            sources: {
                config: "arguments",
                verbose: undefined,
                depth: "arguments",
                json: undefined,
            },
        });
    });

    it("reads a mistyped option", () => {
        expect(read(["outline", "--dpeth", "2"])).toEqual({
            success: false,
            command: "outline",
            code: "unknownOption",
            reason: 'unknown option "--dpeth". Did you mean "--depth"?',
        });
    });

    it.each([
        [
            ["outline", "--depth", "0"],
            "invalidValue",
            '--depth must be a whole number of at least 1, received "0"',
        ],
        [
            ["--config", "--json"],
            "missingValue",
            '--config needs a value. Write --config=--json if "--json" is the value',
        ],
        [["--config"], "missingValue", "--config needs a value"],
        [
            ["--config=a", "--config=b"],
            "repeatedOption",
            "--config is given more than once",
        ],
        [
            ["outlin"],
            "unknownCommand",
            'unknown command "outlin". Did you mean "outline"?',
        ],
        [["zzz"], "unknownCommand", 'unknown command "zzz"'],
        [["remote", "add"], "missingPositional", "missing <name>"],
        [
            ["remote", "add", "a", "x"],
            "invalidValue",
            '<port> must be a number, received "x"',
        ],
        [
            ["remote", "add", "a", "1", "2"],
            "unexpectedPositional",
            'unexpected argument "2"',
        ],
        [
            ["outline", "-json"],
            "unknownOption",
            'unknown option "-json". Did you mean "--json"?',
        ],
        [["-z"], "unknownOption", 'unknown option "-z"'],
        [["-zh"], "unknownOption", 'unknown option "-z"'],
        [
            ["outline", "--no-jsn"],
            "unknownOption",
            'unknown option "--no-jsn". Did you mean "--no-json"?',
        ],
        [["-Vz"], "unknownOption", 'unknown option "-z"'],
        [["-zz=1"], "unknownOption", 'unknown option "-z"'],
        [["-V=1"], "unexpectedValue", "--verbose takes no value"],
        [["--verbose=1"], "unexpectedValue", "--verbose takes no value"],
        [["--help=1"], "unexpectedValue", "--help takes no value"],
        [["--version=1"], "unexpectedValue", "--version takes no value"],
        [
            ["outline", "--no-json=1"],
            "unexpectedValue",
            "--no-json takes no value",
        ],
        [["outline", "-h=1"], "unexpectedValue", "--help takes no value"],
    ])("%j is %s", (words, code, reason) => {
        expect(read(words)).toMatchObject({ success: false, code, reason });
    });

    it("reads nested commands, aliases and inherited options", () => {
        expect(
            read(["-VV", "r", "add", "origin", "-ta", "--tag", "b", "-V"]),
        ).toMatchObject({
            command: "remote add",
            options: { verbose: 3, tag: ["a", "b"] },
            positionals: { name: "origin", port: 22 },
            sources: { tag: "arguments", verbose: "arguments" },
        });
    });

    it("takes a command's option only after its name", () => {
        expect(read(["--depth=1", "outline"])).toMatchObject({
            command: "outline",
            code: "unknownOption",
        });
    });

    it("runs no command when none is written", () => {
        expect(read([])).toMatchObject({ request: "run", command: "" });
        expect(read(["remote"])).toMatchObject({ command: "remote" });
    });

    it("looks up only the first word of a command", () => {
        const given = {
            name: "x",
            positionals: { files: { type: "string", multiple: true } },
            commands: { go: {} },
        } as const;

        expect(
            parseCommandLine({ arguments: ["a", "go"], definition: given }),
        ).toMatchObject({ command: "", positionals: { files: ["a", "go"] } });
        expect(
            parseCommandLine({ arguments: ["--", "go"], definition: given }),
        ).toMatchObject({ command: "", positionals: { files: ["go"] } });
    });

    describe("help and version", () => {
        it.each([
            [["--help"], ""],
            [["-h"], ""],
            [["--nope", "--help"], ""],
            [["--help", "--config"], ""],
            [["--help", "remote", "add"], "remote add"],
            [["remote", "add", "-Vh"], "remote add"],
            [["outline", "--depth", "x", "--help"], "outline"],
            [["--help", "--version"], ""],
        ])("%j asks for help of %j", (words, command) => {
            expect(read(words)).toEqual({
                success: true,
                request: "help",
                command,
            });
        });

        it("does not win over an unknown command", () => {
            expect(read(["--help", "nope"])).toMatchObject({
                code: "unknownCommand",
            });
            expect(read(["--version", "nope"])).toMatchObject({
                code: "unknownCommand",
            });
            expect(read(["--bad", "nope", "--help"])).toMatchObject({
                code: "unknownOption",
            });
        });

        it("gives the version before a command name only", () => {
            for (const words of [
                ["--version"],
                ["-v", "--config"],
                ["--version", "outline"],
            ]) {
                expect(read(words)).toEqual({
                    success: true,
                    request: "version",
                    text: "1.0.0",
                });
            }
            for (const word of ["--version", "-v"]) {
                expect(read(["outline", word])).toMatchObject({
                    code: "unknownOption",
                });
            }
        });

        it("has no --version without a version", () => {
            expect(reasonOf(["--version"], { name: "x" })).toBe(
                'unknown option "--version"',
            );
        });

        it("gives -h and a subcommand's --version to the command", () => {
            const given = {
                name: "x",
                version: { text: "1" },
                options: { host: { type: "string", short: "h" } },
                commands: { a: { options: { version: { type: "string" } } } },
            } as const;

            expect(
                parseCommandLine({
                    arguments: ["a", "-h", "me", "--version", "2"],
                    definition: given,
                }),
            ).toMatchObject({ options: { host: "me", version: "2" } });
            expect(
                parseCommandLine({ arguments: ["--help"], definition: given }),
            ).toMatchObject({ request: "help" });
        });

        it("does not read --help after --", () => {
            expect(read(["outline", "--", "--help"])).toMatchObject({
                positionals: { targets: ["--help"] },
            });
        });
    });

    describe("environment", () => {
        const given = {
            name: "x",
            options: {
                depth: {
                    type: "number",
                    maximum: 9,
                    environmentVariable: "DEPTH",
                    default: 1,
                },
                open: { type: "boolean", environmentVariable: "OPEN" },
                key: {
                    type: "string",
                    choices: ["a"],
                    required: true,
                    environmentVariable: "KEY",
                },
            },
        } as const satisfies CommandLineDefinitionType;

        function readWith(environment: Record<string, string | undefined>) {
            return parseCommandLine({
                arguments: [],
                definition: given,
                environment,
            });
        }

        it("reads a value and says where it came from", () => {
            expect(
                readWith({ DEPTH: "3", OPEN: "off", KEY: "a" }),
            ).toMatchObject({
                options: { depth: 3, open: false, key: "a" },
                sources: { depth: "environment", open: "environment" },
            });
        });

        it("counts an empty or unset variable as unset", () => {
            for (const DEPTH of ["", undefined]) {
                expect(readWith({ DEPTH, KEY: "a" })).toMatchObject({
                    options: { depth: 1, open: false },
                    sources: { depth: "default", open: undefined },
                });
            }
            expect(readWith({ KEY: "" })).toMatchObject({
                code: "missingOption",
            });
        });

        it.each([
            [
                { DEPTH: "secret" },
                "the environment variable DEPTH, read for --depth, must be a number of at most 9",
            ],
            [
                { OPEN: "secret" },
                "the environment variable OPEN, read for --open, must be a yes or no word",
            ],
            [
                { KEY: "secret" },
                'the environment variable KEY, read for --key, must be one of "a"',
            ],
        ])("names a bad variable without its content %j", (bad, reason) => {
            expect(readWith({ KEY: "a", ...bad })).toMatchObject({
                code: "invalidValue",
                reason,
            });
        });

        it("reads process.env", () => {
            const result = parseCommandLine({
                arguments: [],
                definition: {
                    name: "x",
                    options: {
                        path: {
                            type: "string",
                            environmentVariable: "PATH",
                        },
                    },
                },
                environment: process.env,
            });

            expect(result).toMatchObject({
                sources: { path: "environment" },
            });
        });
    });

    describe("numbers", () => {
        const given = {
            name: "x",
            options: {
                any: { type: "number", short: "a" },
                range: { type: "number", minimum: -5, maximum: 5 },
                whole: { type: "number", integer: true },
            },
        } as const satisfies CommandLineDefinitionType;

        it.each([
            [["--any", "-2.5"], { any: -2.5 }],
            [["-a-.5"], { any: -0.5 }],
            [["--any=1e3"], { any: 1000 }],
            [["--range", "-5"], { range: -5 }],
        ])("reads %j", (words, options) => {
            expect(
                parseCommandLine({ arguments: words, definition: given }),
            ).toMatchObject({ options });
        });

        it.each([
            ["--any=", '--any must be a number, received ""'],
            ["--any=0x1f", '--any must be a number, received "0x1f"'],
            ["--any=Infinity", '--any must be a number, received "Infinity"'],
            [
                "--range=6",
                '--range must be a number from -5 to 5, received "6"',
            ],
            ["--whole=1.5", '--whole must be a whole number, received "1.5"'],
            [
                "--whole=9007199254740993",
                '--whole must be a whole number from -9007199254740991 to 9007199254740991, received "9007199254740993"',
            ],
        ])("refuses %j", (word, reason) => {
            expect(reasonOf([word], given)).toBe(reason);
        });
    });

    describe("POSIX utility syntax guidelines", () => {
        const given = {
            name: "u",
            options: {
                a: { type: "boolean", short: "a" },
                b: { type: "boolean", short: "b" },
                c: { type: "string", short: "c" },
            },
            positionals: { operands: { type: "string", multiple: true } },
        } as const satisfies CommandLineDefinitionType;

        it.each([
            ["4: an option starts with -", ["-a"], { a: true }, []],
            [
                "5: flags group, the last with a value",
                ["-abc", "v"],
                { a: true, b: true, c: "v" },
                [],
            ],
            ["6: the value is its own argument", ["-c", "v"], { c: "v" }, []],
            ["10: -- ends the options", ["--", "-a"], { a: false }, ["-a"]],
            ["13: - is an operand", ["-", "-a"], { a: true }, ["-"]],
            [
                "14: an argument read as an option is one",
                ["x", "-a"],
                { a: true },
                ["x"],
            ],
        ])("%s", (_title, words, options, operands) => {
            expect(
                parseCommandLine({ arguments: words, definition: given }),
            ).toMatchObject({ options, positionals: { operands } });
        });

        it("keeps = as part of a short value", () => {
            expect(
                parseCommandLine({
                    arguments: ["-c=80"],
                    definition: given,
                }),
            ).toMatchObject({ options: { c: "=80" } });
        });
    });

    it("takes any value after =", () => {
        expect(
            parseCommandLine({
                arguments: ["--name=-x"],
                definition: {
                    name: "x",
                    options: { name: { type: "string" } },
                },
            }),
        ).toMatchObject({ success: true, options: { name: "-x" } });
    });

    it("asks for no positional of a parent once a command is written", () => {
        expect(
            parseCommandLine({
                arguments: ["go"],
                definition: {
                    name: "x",
                    positionals: { file: { type: "string", required: true } },
                    commands: { go: {} },
                },
            }),
        ).toMatchObject({ success: true, command: "go", positionals: {} });
    });

    it("refuses a required positional after a required one with a default", () => {
        const a = { type: "string", required: true, default: "d" } as const;
        const b = { type: "string", required: true } as const;

        expect(() =>
            parseCommandLine({
                arguments: ["v"],
                definition: { name: "x", positionals: { a, b } },
            }),
        ).toThrow(/definition\.positionals\.b must be optional/);
        expect(
            parseCommandLine({
                arguments: ["v"],
                definition: { name: "x", positionals: { a, b: a } },
            }),
        ).toMatchObject({ success: true, positionals: { a: "v", b: "d" } });
    });

    it("echoes a whole unknown character of a bundle", () => {
        for (const word of ["-😀", "-V😀"]) {
            expect(read([word])).toMatchObject({
                reason: 'unknown option "-😀"',
            });
        }
    });

    it("does not give the version for a bundle with an unknown letter", () => {
        expect(read(["-verbose"])).toMatchObject({
            success: false,
            code: "unknownOption",
            reason: 'unknown option "-e"',
        });
        expect(read(["-v", "-ve"])).toMatchObject({ request: "version" });
        expect(read(["--version", "-ve"])).toMatchObject({
            request: "version",
        });
    });

    it("names a positional as the help does", () => {
        const given = {
            name: "x",
            positionals: {
                sourceFile: {
                    type: "number",
                    valueName: "file",
                    required: true,
                },
            },
        } as const;
        expect(reasonOf([], given)).toBe("missing <file>");
        expect(reasonOf(["a"], given)).toBe(
            '<file> must be a number, received "a"',
        );
    });

    it("cuts and cleans an echoed word", () => {
        const given = { name: "x" };
        expect(reasonOf([`--a\u001b[2J\n\u202E`], given)).toBe(
            'unknown option "--a\uFFFD[2J\uFFFD\uFFFD"',
        );
        expect(reasonOf(["x".repeat(500)], given)).toBe(
            `unexpected argument "${"x".repeat(100)}…"`,
        );
        expect(reasonOf(["😀".repeat(150)], given)).toBe(
            `unexpected argument "${"😀".repeat(100)}…"`,
        );
        expect(reasonOf(["x".repeat(100)], given)).toBe(
            `unexpected argument "${"x".repeat(100)}"`,
        );
    });

    it("copies a default list and leaves its input alone", () => {
        const given = Object.freeze({
            name: "x",
            options: {
                tag: {
                    type: "string",
                    multiple: true,
                    default: Object.freeze(["a"]),
                },
            },
        } as const);
        const result = parseCommandLine({
            arguments: Object.freeze([]),
            definition: given,
        });

        expect(result).toMatchObject({ options: { tag: ["a"] } });
        if (result.success && result.request === "run") {
            expect(result.options.tag).not.toBe(given.options.tag.default);
        }
    });

    describe("definitions", () => {
        const flag = { type: "boolean" } as const;
        const text = { type: "string" } as const;
        let deep: object = {};
        for (let level = 0; level < 16; level += 1)
            deep = { commands: { a: deep } };

        it.each<[string, string, object]>([
            [
                "option name",
                "definition.options.a_b must be letters and digits joined by single hyphens, starting with a letter",
                { options: { a_b: flag } },
            ],
            [
                "option name",
                "definition.options.a--b must be letters and digits joined by single hyphens, starting with a letter",
                { options: { "a--b": flag } },
            ],
            [
                "option name",
                "definition.options.1a must be letters and digits joined by single hyphens, starting with a letter",
                { options: { "1a": flag } },
            ],
            [
                "positional name",
                "definition.positionals.a b must be letters and digits joined by single hyphens, starting with a letter",
                { positionals: { "a b": text } },
            ],
            [
                "command name",
                "definition.commands.-a must be letters and digits joined by single hyphens, starting with a letter",
                { commands: { "-a": {} } },
            ],
            [
                "alias",
                "definition.commands.a must be letters and digits joined by single hyphens, starting with a letter, received b c",
                { commands: { a: { aliases: ["b c"] } } },
            ],
            [
                "short",
                "definition.options.a.short must be one ASCII letter",
                { options: { a: { ...flag, short: "1" } } },
            ],
            [
                "short twice",
                "definition.commands.c.options.b.short must be a letter used once",
                {
                    options: { a: { ...flag, short: "x" } },
                    commands: {
                        c: { options: { b: { ...flag, short: "x" } } },
                    },
                },
            ],
            [
                "name twice",
                "definition.commands.c.options.a must be a name used once",
                {
                    options: { a: flag },
                    commands: { c: { options: { a: flag } } },
                },
            ],
            [
                "alias twice",
                "definition.commands.b must be a name used once",
                { commands: { a: { aliases: ["c"] }, b: { aliases: ["c"] } } },
            ],
            [
                "help",
                "definition.options.help must be a name other than help",
                { options: { help: flag } },
            ],
            [
                "version",
                "definition.options must be free of the names version takes, received version",
                { version: { text: "1" }, options: { version: flag } },
            ],
            [
                "version short",
                "definition.options must be free of the names version takes, received v",
                {
                    version: { text: "1", short: "v" },
                    options: { a: { ...flag, short: "v" } },
                },
            ],
            [
                "version short letter",
                "definition.version.short must be one ASCII letter",
                { version: { text: "1", short: "vv" } },
            ],
            [
                "version short h",
                "definition.version.short must be a letter other than h",
                { version: { text: "1", short: "h" } },
            ],
            [
                "no- after",
                "definition.options.no-x must be a name that no --no- form takes",
                { options: { x: flag, "no-x": text } },
            ],
            [
                "no- before",
                "definition.options.x must be a name that no --no- form takes",
                { options: { "no-x": text, x: flag } },
            ],
            [
                "required order",
                "definition.positionals.b must be optional",
                { positionals: { a: text, b: { ...text, required: true } } },
            ],
            [
                "list order",
                "definition.positionals.a must be the last positional to be multiple",
                { positionals: { a: { ...text, multiple: true }, b: text } },
            ],
            [
                "empty choices",
                "definition.options.a.choices must be a list that is not empty",
                { options: { a: { ...text, choices: [] } } },
            ],
            [
                "limits",
                "definition.options.a.minimum must be at most the maximum 1",
                { options: { a: { type: "number", minimum: 2, maximum: 1 } } },
            ],
            [
                "default choice",
                'definition.options.a.default must be one of "x"',
                { options: { a: { ...text, choices: ["x"], default: "y" } } },
            ],
            [
                "default list",
                'definition.options.a.default must be one of "x"',
                {
                    options: {
                        a: {
                            ...text,
                            choices: ["x"],
                            multiple: true,
                            default: ["x", "y"],
                        },
                    },
                },
            ],
            [
                "default number",
                "definition.positionals.a.default must be a whole number",
                {
                    positionals: {
                        a: { type: "number", integer: true, default: 1.5 },
                    },
                },
            ],
            [
                "default NaN",
                "definition.options.a.default must be a number, received NaN",
                { options: { a: { type: "number", default: Number.NaN } } },
            ],
            [
                "depth",
                "definition.commands must be at most 16 levels deep",
                { commands: { a: deep } },
            ],
        ])("throws a RangeError for a bad %s", (_title, message, part) => {
            const given = { name: "x", ...part } as CommandLineDefinitionType;

            expect(() =>
                parseCommandLine({ arguments: [], definition: given }),
            ).toThrow(RangeError);
            expect(() =>
                parseCommandLine({ arguments: [], definition: given }),
            ).toThrow(`parseCommandLine: ${message}`);
        });

        it("names the place in the message", () => {
            expect(() =>
                reasonOf([], {
                    name: "x",
                    commands: {
                        a: { options: { b: { ...flag, short: "bb" } } },
                    },
                }),
            ).toThrow(
                "parseCommandLine: definition.commands.a.options.b.short must be one ASCII letter, received bb",
            );
        });

        it("takes 16 levels, shared names between sibling commands, a no-x beside a string x and letters of any language", () => {
            expect(() => reasonOf([], { name: "x", ...deep })).not.toThrow();
            expect(() =>
                reasonOf([], {
                    name: "x",
                    options: { x: text, "no-x": flag, année: flag },
                    commands: {
                        a: { options: { b: flag } },
                        c: { options: { b: flag } },
                    },
                }),
            ).not.toThrow();
        });
    });
});

describe("parseCommandLine types", () => {
    it("narrows by command", () => {
        const result = read(["outline"]);
        if (!result.success || result.request !== "run") return;

        expectTypeOf(result.command).toEqualTypeOf<
            "" | "outline" | "remote" | "remote add"
        >();
        switch (result.command) {
            case "outline":
                expectTypeOf(result.options).toEqualTypeOf<{
                    config: string;
                    verbose: number;
                    depth: number | undefined;
                    json: boolean;
                }>();
                expectTypeOf(result.positionals).toEqualTypeOf<{
                    targets: string[];
                }>();
                break;
            case "remote add":
                expectTypeOf(result.options).toEqualTypeOf<{
                    config: string;
                    verbose: number;
                    tag: string[];
                }>();
                expectTypeOf(result.positionals).toEqualTypeOf<{
                    name: string;
                    port: number;
                }>();
                break;
        }
        expect(result.command).toBe("outline");
    });

    it("lists the command paths", () => {
        expectTypeOf<CommandPathType<typeof definition>>().toEqualTypeOf<
            "" | "outline" | "remote" | "remote add"
        >();
    });

    it("infers an inline definition with choices", () => {
        const result = parseCommandLine({
            arguments: [],
            definition: {
                name: "x",
                options: {
                    format: { type: "string", choices: ["text", "md"] },
                    size: { type: "number", required: true, multiple: false },
                },
                positionals: {
                    mode: { type: "string", choices: ["a"], default: "a" },
                },
            },
        });
        if (result.success && result.request === "run") {
            expectTypeOf(result.command).toEqualTypeOf<"">();
            expectTypeOf(result.options).toEqualTypeOf<{
                format: "text" | "md" | undefined;
                size: number;
            }>();
            expectTypeOf(result.positionals).toEqualTypeOf<{ mode: "a" }>();
        }
    });

    it("types a list flag that is not known until run time", () => {
        function readTags(many: boolean) {
            return parseCommandLine({
                arguments: ["--tag=a"],
                definition: {
                    name: "x",
                    options: { tag: { type: "string", multiple: many } },
                },
            });
        }
        const result = readTags(true);
        if (result.success && result.request === "run") {
            expectTypeOf(result.options.tag).toEqualTypeOf<
                string | string[] | undefined
            >();
        }
        expect(result).toMatchObject({ options: { tag: ["a"] } });
    });

    it("stays usable for a definition of the general type", () => {
        const general: CommandLineDefinitionType = definition;
        const result: CommandLineResultType = parseCommandLine({
            arguments: ["outline"],
            definition: general,
        });
        if (result.success && result.request === "run") {
            expectTypeOf(result.command).toEqualTypeOf<string>();
            expectTypeOf(result.options.depth).toEqualTypeOf<
                string | number | boolean | string[] | number[] | undefined
            >();
        }
        expect(result).toMatchObject({ command: "outline" });
    });

    it("refuses a property an inline definition does not have", () => {
        const read = () => [
            parseCommandLine({
                arguments: [],
                definition: {
                    name: "x",
                    // @ts-expect-error: a mistyped name
                    comands: {},
                },
            }),
            parseCommandLine({
                arguments: [],
                definition: {
                    name: "x",
                    options: {
                        // @ts-expect-error: a boolean cannot be required
                        a: { type: "boolean", required: true },
                        // @ts-expect-error: a count has no default
                        b: { type: "count", default: 3 },
                        // @ts-expect-error: a mistyped name
                        c: { type: "string", requried: true },
                        // @ts-expect-error: text has no minimum
                        d: { type: "string", minimum: 1 },
                    },
                    positionals: {
                        // @ts-expect-error: a mistyped name
                        e: { type: "string", requried: true },
                    },
                },
            }),
            parseCommandLine({
                arguments: [],
                definition: {
                    name: "x",
                    // @ts-expect-error: a mistyped name
                    version: { text: "1", shrot: "v" },
                    commands: {
                        // @ts-expect-error: a mistyped name below a command
                        a: { commands: { b: { optons: {} } } },
                    },
                },
            }),
        ];
        expect(read).not.toThrow();
    });
});

describe("parseCommandLine types of parts added by a condition", () => {
    const run = (isOn: boolean) =>
        parseCommandLine({
            arguments: ["a", "-v"],
            definition: {
                name: "x",
                options: {
                    ...(isOn
                        ? { v: { type: "boolean", short: "v" } as const }
                        : {}),
                },
                commands: {
                    ...(isOn
                        ? {
                              a: {
                                  options: { f: { type: "boolean" } },
                                  commands: { b: {} },
                              } as const,
                          }
                        : {}),
                },
            },
        });

    it("types a conditional subcommand and boolean", () => {
        const result = run(true);
        if (!result.success || result.request !== "run") return;

        expectTypeOf(result.command).toEqualTypeOf<"" | "a" | "a b">();
        expectTypeOf(result.options.v).toEqualTypeOf<boolean | undefined>();
        if (result.command === "a") {
            expectTypeOf(result.options.f).toEqualTypeOf<boolean>();
        }
        expect(result.options).toEqual({ v: true, f: false });
    });

    it("types options that are all added by a condition", () => {
        const isOn = Math.random() < 2;
        const result = parseCommandLine({
            arguments: [],
            definition: {
                name: "x",
                ...(isOn ? { options: { n: { type: "count" } } as const } : {}),
            },
        });
        if (!result.success || result.request !== "run") return;

        expectTypeOf(result.options.n).toEqualTypeOf<number | undefined>();
        expect(result.options.n).toBe(0);
    });

    it("types a choice between two, each spread on its own", () => {
        const isOn = Math.random() < 2;
        const definition = {
            name: "x",
            options: {
                ...(isOn ? { trace: { type: "boolean" } } : {}),
                ...(isOn ? {} : { quiet: { type: "count" } }),
            },
            commands: { ...(isOn ? { up: {} } : {}) },
        } as const satisfies CommandLineDefinitionType;
        const result = parseCommandLine({ arguments: [], definition });
        if (!result.success || result.request !== "run") return;

        expectTypeOf(result.command).toEqualTypeOf<"" | "up">();
        expectTypeOf(result.options.trace).toEqualTypeOf<boolean | undefined>();
        expectTypeOf(result.options.quiet).toEqualTypeOf<number | undefined>();
        expect(result.options).toEqual({ trace: false });
    });
});
