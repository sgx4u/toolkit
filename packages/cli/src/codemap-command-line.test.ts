import { describe, expect, it } from "vitest";
import { parseCommandLine } from "./index.js";
import type { CommandLineDefinitionType } from "./index.js";

/**
 * The whole command line of `codemap`, the repository mapper of this
 * toolkit, as one definition, to show that a real program fits.
 */
const codemap = {
    name: "codemap",
    version: { text: "1.0.0", short: "v" },
    options: {
        config: {
            type: "string",
            valueName: "path",
            default: "docs/graph/codemap.config.json",
        },
    },
    commands: {
        init: {
            options: {
                docs: { type: "string" },
                "write-scripts": { type: "boolean" },
                force: { type: "boolean" },
            },
        },
        update: {},
        ack: {
            options: { "all-edited": { type: "boolean" } },
            positionals: { ids: { type: "string", multiple: true } },
        },
        check: {
            options: {
                format: {
                    type: "string",
                    choices: ["text", "markdown"],
                    default: "text",
                },
                strict: { type: "boolean" },
            },
        },
        tasks: {
            options: {
                docs: { type: "string" },
                check: { type: "boolean" },
            },
        },
        build: { options: { check: { type: "boolean" } } },
        outline: {
            options: {
                depth: { type: "number", integer: true, minimum: 1 },
                json: { type: "boolean" },
            },
            positionals: { targets: { type: "string", multiple: true } },
        },
        show: {
            options: { json: { type: "boolean" } },
            positionals: { id: { type: "string", required: true } },
        },
        impact: {
            options: { json: { type: "boolean" } },
            positionals: {
                targets: { type: "string", multiple: true, required: true },
            },
        },
        "docs-check": { options: { docs: { type: "string" } } },
    },
} as const satisfies CommandLineDefinitionType;

function read(words: string[]) {
    return parseCommandLine({ arguments: words, definition: codemap });
}

describe("the codemap command line", () => {
    const runs: [string[], string, object, object][] = [
        [
            ["init", "--docs", "manual", "--force"],
            "init",
            { docs: "manual", force: true, "write-scripts": false },
            {},
        ],
        [
            ["init", "--docs=manual", "--write-scripts"],
            "init",
            { docs: "manual", "write-scripts": true },
            {},
        ],
        [["update", "--config", "a.json"], "update", { config: "a.json" }, {}],
        [
            ["--config=a.json", "ack", "--all-edited"],
            "ack",
            { config: "a.json", "all-edited": true },
            { ids: [] },
        ],
        [["ack", "one", "two"], "ack", {}, { ids: ["one", "two"] }],
        [
            ["check", "--format=markdown", "--strict"],
            "check",
            { format: "markdown", strict: true },
            {},
        ],
        [
            ["tasks", "--check", "--docs", "docs"],
            "tasks",
            { check: true, docs: "docs" },
            {},
        ],
        [["build", "--check"], "build", { check: true }, {}],
        [
            ["outline", "src", "--depth", "2", "--json"],
            "outline",
            { depth: 2, json: true },
            { targets: ["src"] },
        ],
        [["show", "--json", "a#b"], "show", { json: true }, { id: "a#b" }],
        [
            ["impact", "src/a.ts", "b"],
            "impact",
            { json: false },
            { targets: ["src/a.ts", "b"] },
        ],
        [["docs-check", "--docs=manual"], "docs-check", { docs: "manual" }, {}],
    ];

    it.each(runs)("%j", (words, command, options, positionals) => {
        expect(read(words)).toMatchObject({
            success: true,
            command,
            options,
            positionals,
        });
    });

    it.each([
        [["outline", "--depth", "0"], "invalidValue"],
        [["outline", "--depth", "1.5"], "invalidValue"],
        [["outline", "--depth"], "missingValue"],
        [["outline", "--nope"], "unknownOption"],
        [["check", "--format", "json"], "invalidValue"],
        [["check", "extra"], "unexpectedPositional"],
        [["build", "--force"], "unknownOption"],
        [["update", "now"], "unexpectedPositional"],
        [["show"], "missingPositional"],
        [["show", "a", "b"], "unexpectedPositional"],
        [["impact"], "missingPositional"],
        [["--config", "a", "--config", "b", "update"], "repeatedOption"],
        [["--config", "--json", "update"], "missingValue"],
        [["nope"], "unknownCommand"],
    ])("refuses %j", (words, code) => {
        expect(read(words)).toMatchObject({ success: false, code });
    });

    it("says where the config came from", () => {
        expect(read(["update"])).toMatchObject({
            sources: { config: "default" },
        });
        expect(read(["update", "--config", "x"])).toMatchObject({
            sources: { config: "arguments" },
        });
    });

    it("answers --version, -v and --help", () => {
        for (const words of [["--version"], ["-v"]]) {
            expect(read(words)).toMatchObject({ text: "1.0.0" });
        }
        expect(read(["outline", "--depth", "0", "-h"])).toEqual({
            success: true,
            request: "help",
            command: "outline",
        });
        expect(read([])).toMatchObject({ request: "run", command: "" });
    });
});
