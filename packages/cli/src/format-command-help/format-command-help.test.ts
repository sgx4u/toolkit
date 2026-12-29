import { getDisplayWidth } from "@sgx4u/string";
import { describe, expect, it } from "vitest";
import { formatCommandHelp } from "../index.js";
import type { CommandLineDefinitionType } from "../index.js";

const outline = {
    description: "Print what is inside the project, folders or files",
    options: {
        depth: {
            type: "number",
            integer: true,
            minimum: 1,
            valueName: "n",
            description: "Levels to print",
        },
        json: { type: "boolean", description: "Print JSON" },
    },
    positionals: {
        targets: {
            type: "string",
            multiple: true,
            description: "Folders or files",
        },
    },
} as const;

const codemap = {
    name: "codemap",
    options: {
        config: {
            type: "string",
            valueName: "path",
            default: "codemap.config.json",
            description: "Config file",
        },
    },
    commands: { outline },
} as const satisfies CommandLineDefinitionType;

describe("formatCommandHelp", () => {
    it("writes the help of a command", () => {
        expect(
            formatCommandHelp({
                definition: codemap,
                command: "outline",
                width: 60,
            }),
        ).toBe(`Usage: codemap outline [options] [targets...]

Print what is inside the project, folders or files

Arguments:
  [targets...]     Folders or files

Options:
  --depth <n>      Levels to print
  --json           Print JSON
  -h, --help       Print this help

Global options:
  --config <path>  Config file (default:
                   codemap.config.json)`);
    });

    it("writes the help of the program", () => {
        const definition = {
            ...codemap,
            version: { text: "1.0.0", short: "v" },
            commands: {
                outline,
                check: {
                    description: "Fail when the notes do not match the code",
                },
            },
        } as const;

        expect(formatCommandHelp({ definition }))
            .toBe(`Usage: codemap [options] [command]

Commands:
  outline          Print what is inside the project, folders or files
  check            Fail when the notes do not match the code

Options:
  --config <path>  Config file (default: codemap.config.json)
  -h, --help       Print this help
  -v, --version    Print the version`);
    });

    it("writes the notes and terms of every kind", () => {
        const help = formatCommandHelp({
            definition: {
                name: "x",
                version: { text: "1" },
                options: {
                    open: { type: "boolean", default: true },
                    quiet: { type: "boolean", default: false },
                    verbose: { type: "count", short: "V" },
                    tag: { type: "string", multiple: true, default: [] },
                    port: {
                        type: "number",
                        short: "p",
                        required: true,
                        environmentVariable: "PORT",
                    },
                    format: {
                        type: "string",
                        choices: ["a", "b"],
                        default: "a",
                        required: true,
                    },
                    name: { type: "string", default: "" },
                    host: { type: "boolean", short: "h" },
                },
                positionals: {
                    id: { type: "string", required: true, valueName: "key" },
                    more: { type: "number", multiple: true, default: [1, 2] },
                },
                commands: { a: { aliases: ["b"] } },
            },
        });

        expect(help).toBe(`Usage: x [options] <key> [more...]
       x [options] [command]

Arguments:
  <key>
  [more...]            (default: 1, 2)

Commands:
  a, b

Options:
  --[no-]open          (default: true)
  --quiet
  -V, --verbose        (repeatable)
  --tag <value>        (repeatable)
  -p, --port <number>  (required) (env: PORT)
  --format <value>     (choices: a, b) (default: a)
  --name <value>       (default: "")
  -h, --host
  --help               Print this help
  --version            Print the version`);
    });

    it("leaves -h out below a command that takes it", () => {
        const help = formatCommandHelp({
            definition: {
                name: "x",
                options: { host: { type: "string", short: "h" } },
                commands: { a: { commands: { b: {} } } },
            },
            command: "a b",
        });

        expect(help).toContain("  --help ");
        expect(help).not.toContain("-h, --help");
        expect(help).toContain("Global options:\n  -h, --host <value>");
    });

    it("puts the description of a long term on the next line", () => {
        const definition = {
            name: "x",
            options: {
                "a-very-long-option-name-indeed": {
                    type: "boolean",
                    description: "Long",
                },
            },
        } as const;

        expect(formatCommandHelp({ definition, width: 40 })).toContain(
            "  --a-very-long-option-name-indeed\n              Long\n  -h, --help  Print this help",
        );
    });

    const wide = {
        name: "x",
        description: "这是一个很长的说明文字。".repeat(10),
        options: {
            語: { type: "string", description: "設定ファイル ".repeat(10) },
        },
    } as const;

    it.each([0, 40, Number.NaN, -1])("writes a width of %s as 40", (width) => {
        const help = formatCommandHelp({ definition: wide, width });

        expect(help).toBe(formatCommandHelp({ definition: wide, width: 40 }));
        for (const line of help.split("\n")) {
            expect(getDisplayWidth(line)).toBeLessThanOrEqual(40);
        }
    });

    it("wraps at 80 by default and not at all for Infinity", () => {
        expect(formatCommandHelp({ definition: wide })).toBe(
            formatCommandHelp({ definition: wide, width: 80 }),
        );
        const help = formatCommandHelp({
            definition: wide,
            width: Number.POSITIVE_INFINITY,
        });

        expect(help.split("\n")).toHaveLength(7);
        expect(help.endsWith("\n")).toBe(false);
    });

    it.each(["nope", "outline x", "constructor", " "])(
        "throws for the command %j",
        (command) => {
            expect(() =>
                formatCommandHelp({ definition: codemap, command }),
            ).toThrow(
                `formatCommandHelp: command must be a command of the definition, received "${command}"`,
            );
        },
    );

    it("drops the newlines a description ends with", () => {
        const help = formatCommandHelp({
            definition: {
                name: "x",
                description: "Does x.\n",
                options: { o: { type: "string", description: "Out\n" } },
                commands: {
                    go: {
                        description: "Goes\n",
                        options: { p: { type: "count" } },
                    },
                },
            },
        });
        expect(help).toBe(
            "Usage: x [options] [command]\n\nDoes x.\n\nCommands:\n  go           Goes\n\nOptions:\n  --o <value>  Out\n  -h, --help   Print this help",
        );
    });

    it('writes an empty choice and an empty value of a list default as ""', () => {
        const help = formatCommandHelp({
            definition: {
                name: "x",
                options: {
                    a: { type: "string", multiple: true, default: [""] },
                    b: { type: "string", choices: ["", "c"] },
                },
            },
        });
        expect(help).toContain('(default: "") (repeatable)');
        expect(help).toContain('(choices: "", c)');
    });

    it("writes a required positional with a default as one to leave out", () => {
        const help = formatCommandHelp({
            definition: {
                name: "x",
                positionals: {
                    p: { type: "string", required: true, default: "a" },
                },
            },
        });
        expect(help).toContain("Usage: x [options] [p]");
        expect(help).toContain("  [p]         (default: a)");
    });

    it("keeps a term wider than the width on one line", () => {
        const help = formatCommandHelp({
            definition: {
                name: "x",
                options: {
                    "a-very-long-option-name-for-testing-width": {
                        type: "string",
                        valueName: "a-long-value-name",
                    },
                },
            },
            width: 40,
        });
        expect(help).toContain(
            "\n  --a-very-long-option-name-for-testing-width <a-long-value-name>\n",
        );
    });

    it("writes a usage line each for positionals and subcommands", () => {
        const definition = {
            name: "x",
            positionals: { files: { type: "string", multiple: true } },
            commands: { go: {} },
        } as const;

        expect(formatCommandHelp({ definition })).toMatch(
            /^Usage: x \[options\] \[files\.\.\.\]\n {7}x \[options\] \[command\]\n\n/,
        );
    });

    it("shows the --no- form of a boolean a variable can turn on", () => {
        const help = formatCommandHelp({
            definition: {
                name: "x",
                options: {
                    color: { type: "boolean", environmentVariable: "COLOR" },
                },
            },
        });

        expect(help).toContain("  --[no-]color  (env: COLOR)");
    });

    it("throws for a bad definition", () => {
        expect(() =>
            formatCommandHelp({
                definition: { name: "x", options: { help: { type: "count" } } },
            }),
        ).toThrow(/^formatCommandHelp: definition\.options\.help/);
    });
});

describe("formatCommandHelp, long text", () => {
    it("continues a usage line under the program name", () => {
        const help = formatCommandHelp({
            definition: {
                name: "a-program-with-a-long-name",
                positionals: {
                    source: { type: "string", required: true },
                    destination: { type: "string", required: true },
                },
            },
            width: 40,
        });

        expect(help.split("\n\n")[0]).toBe(
            "Usage: a-program-with-a-long-name\n       [options] <source> <destination>",
        );
    });

    it("keeps a usage term that is wider than the width on one line", () => {
        const help = formatCommandHelp({
            definition: {
                name: "mycli",
                positionals: {
                    "destination-directory-for-all-output": {
                        type: "string",
                        required: true,
                    },
                },
            },
            width: 40,
        });

        expect(help).toContain(
            "\n       <destination-directory-for-all-output>\n",
        );
    });

    it.each([
        ["\n", '"\\n"'],
        ["\t", '"\\t"'],
        [" ", '" "'],
    ])("quotes a default of white space only: %j", (value, written) => {
        const help = formatCommandHelp({
            definition: {
                name: "x",
                options: { sep: { type: "string", default: value } },
            },
        });

        expect(help).toContain(`(default: ${written})`);
    });

    it("repeats an unknown command safely", () => {
        expect(() =>
            formatCommandHelp({
                definition: { name: "x" },
                command: `\u001B${"a".repeat(200)}`,
            }),
        ).toThrow(`received "\uFFFD${"a".repeat(99)}…"`);
    });
});
