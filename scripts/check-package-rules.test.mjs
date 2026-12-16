/**
 * Checks each package rule on small fixture packages, in a failing and a
 * passing form, and how findings are compared with the baseline.
 */

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
    compareWithBaseline,
    describeProblems,
    findRuleViolations,
} from "./check-package-rules.mjs";

const manifest = {
    name: "@sgx4u/fixture",
    exports: {
        ".": { "@sgx4u/source": "./src/index.ts" },
        "./package.json": "./package.json",
    },
    scripts: {
        "check:package": "publint && node ../../scripts/check-size-budget.mjs",
        size: "size-limit --config ./size-limit.config.js",
    },
};

const implementation = [
    'import type { ParseJsonOptions } from "./parse-json.type.js";',
    "",
    "/** Parses text. */",
    "export function parseJson(options: ParseJsonOptions): string {",
    "    return options.text;",
    "}",
    "",
].join("\n");

// A package that follows every rule.
const validFiles = {
    "package.json": JSON.stringify(manifest),
    "size-limit.config.js": "export default [];\n",
    "FUNCTIONS.md":
        "| Function | Use |\n| --- | --- |\n| [`parseJson`](./src/parse-json/parse-json.md) | Parses text |\n",
    "src/index.ts":
        'export * from "./parse-json/parse-json.js";\nexport type * from "./parse-json/parse-json.type.js";\n',
    "src/parse-json/parse-json.ts": implementation,
    "src/parse-json/parse-json.type.ts":
        "export type ParseJsonOptions = { text: string };\n",
    "src/parse-json/parse-json.test.ts":
        'import { parseJson } from "./parse-json.js";\n\nparseJson({ text: "" });\n',
    "src/parse-json/parse-json.md": "# parseJson\n",
};

/**
 * Checks the valid package with some files replaced, added or left out.
 *
 * @param {Record<string, string | undefined>} [changes] File contents by path. `undefined` leaves the file out.
 */
function check(changes = {}) {
    const directory = mkdtempSync(path.join(tmpdir(), "package-rules-"));
    try {
        for (const [name, content] of Object.entries({
            ...validFiles,
            ...changes,
        })) {
            if (content === undefined) continue;
            const file = path.join(directory, name);
            mkdirSync(path.dirname(file), { recursive: true });
            writeFileSync(file, content);
        }
        return findRuleViolations(directory);
    } finally {
        rmSync(directory, { recursive: true, force: true });
    }
}

/**
 * @param {ReturnType<typeof findRuleViolations>} findings
 */
function summarize(findings) {
    return findings.map(
        ({ rule, key, file, line }) => `${rule}: ${key} at ${file}:${line}`,
    );
}

/**
 * @param {Record<string, unknown>} changes Fields to replace. `undefined` removes one.
 */
function changeManifest(changes) {
    return { "package.json": JSON.stringify({ ...manifest, ...changes }) };
}

test("a package that follows every rule has no finding", () => {
    assert.deepEqual(check(), []);
});

test("a function folder without its test file is a layout finding", () => {
    const testFile = "src/parse-json/parse-json.test.ts";
    assert.deepEqual(summarize(check({ [testFile]: undefined })), [
        `layout: ${testFile} at ${testFile}:1`,
    ]);
});

test("a test without the file it tests is a layout finding", () => {
    assert.deepEqual(
        summarize(check({ "src/utils/utils.test.ts": "export {};\n" })),
        ["layout: src/utils/utils.ts at src/utils/utils.ts:1"],
    );
});

test("an exported type in the function's own file needs a type file", () => {
    const changes = {
        "src/index.ts": 'export * from "./parse-json/parse-json.js";\n',
        "src/parse-json/parse-json.type.ts": undefined,
    };
    const untyped =
        "/** Parses text. */\nexport const parseJson = (text: string) => text;\n";
    assert.deepEqual(
        check({ ...changes, "src/parse-json/parse-json.ts": untyped }),
        [],
    );
    assert.deepEqual(
        summarize(
            check({
                ...changes,
                "src/parse-json/parse-json.ts": `${untyped}export type Text = string;\n`,
            }),
        ),
        [
            "layout: src/parse-json/parse-json.type.ts at src/parse-json/parse-json.type.ts:1",
        ],
    );
});

test("a folder that groups files needs no file of its own name", () => {
    assert.deepEqual(
        check({
            "src/utils/first.util.ts": "export const first = 1;\n",
            "src/types/types.type.ts": "export type Text = string;\n",
        }),
        [],
    );
});

test("an index.ts that holds code is a barrel finding", () => {
    assert.deepEqual(
        summarize(
            check({
                "src/index.ts": `${validFiles["src/index.ts"]}const limit = 1;\n`,
                "src/utils/index.ts": "export const first = 1;\n",
            }),
        ),
        [
            "barrel: src/index.ts at src/index.ts:3",
            "barrel: src/utils/index.ts at src/utils/index.ts:1",
        ],
    );
});

test("a relative import without .js is a finding in every import form", () => {
    for (const statement of [
        'import { a } from "./other";',
        'export { a } from "./other";',
        'const other = import("./other");',
        'type Other = import("./other").Other;',
    ]) {
        assert.deepEqual(
            summarize(check({ "src/utils/first.ts": `\n${statement}\n` })),
            [
                "import-extension: src/utils/first.ts ./other at src/utils/first.ts:2",
            ],
            statement,
        );
    }
});

test("a .js, a .json and a package import are fine", () => {
    assert.deepEqual(
        check({
            "src/utils/first.ts":
                'import "./other.js";\nimport "./data.json";\nimport "vitest";\n',
        }),
        [],
    );
});

test("an export without a JSDoc block is a finding", () => {
    assert.deepEqual(
        summarize(
            check({
                "src/parse-json/parse-json.ts": implementation.replace(
                    "/** Parses text. */",
                    "// Parses text.",
                ),
            }),
        ),
        ["jsdoc: parseJson at src/parse-json/parse-json.ts:4"],
    );
});

test("one documented overload is enough", () => {
    assert.deepEqual(
        check({
            "src/parse-json/parse-json.ts": [
                "/** Parses text. */",
                "export function parseJson(text: string): string;",
                "export function parseJson(text: string, limit: number): string;",
                "export function parseJson(text: string): string {",
                "    return text;",
                "}",
            ].join("\n"),
        }),
        [],
    );
});

test("an export without a guide is a finding", () => {
    const withoutGuide = { "src/parse-json/parse-json.md": undefined };
    assert.deepEqual(summarize(check(withoutGuide)), [
        "guide: parseJson at src/parse-json/parse-json.ts:4",
    ]);
});

test("functions in one folder may share its guide", () => {
    assert.deepEqual(
        check({
            "src/index.ts": 'export * from "./json/parse-json.js";\n',
            "src/json/parse-json.ts":
                "/** Parses text. */\nexport const parseJson = 1;\n",
            "src/json/json.md": "# JSON\n",
        }),
        [],
    );
});

test("an export without a FUNCTIONS.md row is a finding", () => {
    assert.deepEqual(
        summarize(check({ "FUNCTIONS.md": "The text names `parseJson`.\n" })),
        ["functions-row: parseJson at src/parse-json/parse-json.ts:4"],
    );
    assert.deepEqual(check({ "FUNCTIONS.md": "### `parseJson`\n" }), []);
});

test("only a private package may go without FUNCTIONS.md", () => {
    const withoutDocs = {
        "FUNCTIONS.md": undefined,
        "src/parse-json/parse-json.md": undefined,
    };
    assert.deepEqual(
        check({ ...withoutDocs, ...changeManifest({ private: true }) }),
        [],
    );
    assert.deepEqual(
        check(withoutDocs).map(({ rule }) => rule),
        ["guide", "functions-row"],
    );
});

test("a name with two capitals in a row is a finding", () => {
    assert.deepEqual(
        summarize(
            check({
                "FUNCTIONS.md": "### `parseJSON`\n",
                "src/parse-json/parse-json.ts": implementation
                    .replace("parseJson(", "parseJSON(")
                    .replaceAll("ParseJsonOptions", "ParseJSONOptions"),
                "src/parse-json/parse-json.type.ts":
                    "export type ParseJSONOptions = { text: string };\n",
            }),
        ),
        [
            "name: parseJSON at src/parse-json/parse-json.ts:4",
            "name: ParseJSONOptions at src/parse-json/parse-json.type.ts:1",
        ],
    );
});

test("a renamed re-export is checked under its public name", () => {
    assert.deepEqual(
        summarize(
            check({
                "FUNCTIONS.md": "### `parseJSON`\n",
                "src/index.ts":
                    'export { parseJson as parseJSON } from "./parse-json/parse-json.js";\n',
            }),
        ),
        ["name: parseJSON at src/parse-json/parse-json.ts:4"],
    );
});

test("an interface needs a comment with the reason", () => {
    const typeFile = "src/parse-json/parse-json.type.ts";
    const declaration = "export interface ParseJsonOptions { text: string }\n";
    for (const comment of ["", "/** The options. */\n"]) {
        assert.deepEqual(
            summarize(check({ [typeFile]: `${comment}${declaration}` })),
            [
                `interface: ${typeFile} ParseJsonOptions at ${typeFile}:${comment === "" ? 1 : 2}`,
            ],
        );
    }
    assert.deepEqual(
        check({
            [typeFile]: `// An interface, because callers extend it.\n${declaration}`,
        }),
        [],
    );
});

test("a reason above a namespace covers the interfaces inside it", () => {
    const namespace =
        "export declare namespace Shapes {\n    interface Issue { message: string }\n}\n";
    const file = "src/types/shapes.type.ts";
    assert.deepEqual(summarize(check({ [file]: namespace })), [
        `interface: ${file} Issue at ${file}:2`,
    ]);
    assert.deepEqual(
        check({
            [file]: `// Each interface stays, because the standard defines it.\n${namespace}`,
        }),
        [],
    );
});

test("a published package without size-limit.config.js fails", () => {
    const withoutConfig = { "size-limit.config.js": undefined };
    assert.deepEqual(summarize(check(withoutConfig)), [
        "size-budget: size-limit.config.js at size-limit.config.js:1",
    ]);
});

test("a private package needs a budget only when it uses size-limit", () => {
    const withoutBudget = { "size-limit.config.js": undefined };
    const privatePackage = { private: true, scripts: {} };
    assert.deepEqual(
        check({ ...withoutBudget, ...changeManifest(privatePackage) }),
        [],
    );
    assert.deepEqual(
        check({
            ...withoutBudget,
            ...changeManifest({
                ...privatePackage,
                devDependencies: { "size-limit": "catalog:" },
            }),
        }).map(({ key }) => key),
        ["size-limit.config.js", "check:package script"],
    );
});

test("a budget in any other place fails", () => {
    assert.deepEqual(
        check(changeManifest({ "size-limit": [] })).map(({ key }) => key),
        ["size-limit field"],
    );
    for (const name of [".size-limit.json", ".size-limit.js", ".size-limit"]) {
        assert.deepEqual(
            check({ [name]: "[]" }).map(({ key }) => key),
            [name],
        );
    }
});

test("a size-limit command without --config fails", () => {
    assert.deepEqual(
        check(
            changeManifest({
                scripts: {
                    "check:package":
                        "publint && node ../../scripts/check-size-budget.mjs",
                    size: "size-limit --json",
                },
            }),
        ).map(({ key }) => key),
        ["size script"],
    );
});

test("check:package must fit the limits through the size budget script", () => {
    for (const command of [
        "publint && size-limit --config ./size-limit.config.js",
        "publint && node scripts/check-size-budget.mjs",
        "publint",
    ]) {
        assert.deepEqual(
            check(
                changeManifest({
                    scripts: {
                        "check:package": command,
                        size: "size-limit --config ./size-limit.config.js",
                    },
                }),
            ).map(({ key }) => key),
            ["check:package script"],
            command,
        );
    }
});

test("a finding outside the baseline is new, and a fixed one is stale", () => {
    const findings = check({
        "src/parse-json/parse-json.md": undefined,
        "FUNCTIONS.md": "",
    });
    const comparison = compareWithBaseline(findings, {
        guide: ["parseJson"],
        name: ["parseJSON"],
    });
    assert.deepEqual(
        comparison.known.map(({ rule }) => rule),
        ["guide"],
    );
    assert.deepEqual(describeProblems("fixture", comparison), [
        "packages/fixture/src/parse-json/parse-json.ts:4 [functions-row] parseJson has no row in FUNCTIONS.md.",
        "scripts/verify-baseline.json lists fixture [name] parseJSON, which is fixed. Remove the entry.",
    ]);
});

test("a package whose findings are all in the baseline has no problem", () => {
    const findings = check({ "src/parse-json/parse-json.md": undefined });
    assert.deepEqual(
        describeProblems(
            "fixture",
            compareWithBaseline(findings, { guide: ["parseJson"] }),
        ),
        [],
    );
});
