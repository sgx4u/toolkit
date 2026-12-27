import { describe, expect, it } from "vitest";
import { createScripts, writeScripts } from "./write-scripts.js";

const scripts = createScripts({
    configPath: undefined,
    docsPath: undefined,
    hasBrain: true,
});

describe("createScripts", () => {
    it("chains the subcommands in their order", () => {
        expect(scripts).toEqual({
            codemap:
                "codemap update && codemap ack --all-edited && codemap tasks && codemap build && codemap check && codemap docs-check",
            "codemap:ci":
                "codemap check --strict && codemap docs-check && codemap build --check",
        });
    });

    it("names a config file and a docs folder in another place", () => {
        expect(
            createScripts({
                configPath: "my docs/map.json",
                docsPath: "wiki",
                hasBrain: true,
            })["codemap:ci"],
        ).toBe(
            'codemap check --strict --config "my docs/map.json" && codemap docs-check --docs wiki --config "my docs/map.json" && codemap build --check --config "my docs/map.json"',
        );
    });
});

describe("writeScripts", () => {
    it.each([
        ["two spaces", "  ", "\n"],
        ["a tab and CRLF", "\t", "\r\n"],
    ])("keeps %s and everything else", (_name, indentation, newline) => {
        const format = (value: unknown): string =>
            `${JSON.stringify(value, null, indentation).replaceAll("\n", newline)}${newline}`;
        const before = {
            name: "shop",
            scripts: { build: "tsc", codemap: "old" },
            type: "module",
        };

        expect(writeScripts(format(before), scripts, true)).toBe(
            format({
                name: "shop",
                scripts: { build: "tsc", ...scripts },
                type: "module",
            }),
        );
    });

    it("adds the scripts key to a file on one line", () => {
        expect(JSON.parse(writeScripts('{"name":"a"}', scripts))).toEqual({
            name: "a",
            scripts,
        });
    });
});

describe("writeScripts guards", () => {
    it("names every script that differs, and accepts the same text", () => {
        const text = JSON.stringify({
            scripts: { codemap: "mine", "codemap:ci": scripts["codemap:ci"] },
        });
        expect(() => writeScripts(text, scripts)).toThrow(
            "different codemap script",
        );
        expect(() =>
            writeScripts(
                JSON.stringify({
                    scripts: { codemap: "a", "codemap:ci": "b" },
                }),
                scripts,
            ),
        ).toThrow(
            "codemap and codemap:ci script. Run it with --force to replace them",
        );
        expect(() =>
            writeScripts(JSON.stringify({ scripts }), scripts),
        ).not.toThrow();
    });

    it.each([
        ["not JSON", "{ x", "not valid JSON"],
        ["an array", "[]", "must hold a JSON object"],
        ["null", "null", "must hold a JSON object"],
        ["string scripts", '{"scripts":"x"}', '"scripts"'],
        ["array scripts", '{"scripts":[]}', '"scripts"'],
        ["null scripts", '{"scripts":null}', '"scripts"'],
    ])("throws for %s", (_label, text, message) => {
        expect(() => writeScripts(text, scripts)).toThrow(message);
    });
});
