/**
 * Checks each package rule on a small fixture repository in a temporary
 * folder, in a failing and a passing form.
 */

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { findRuleViolations } from "./check-package-rules.mjs";

const manifest = {
    name: "@sgx4u/fixture",
    exports: { ".": { "@sgx4u/source": "./src/index.ts" } },
};

// A package that follows every rule.
const validFiles = {
    "packages/fixture/package.json": JSON.stringify(manifest),
    "packages/fixture/FUNCTIONS.md":
        "| Function | Use |\n| --- | --- |\n| [`parseJson`](./src/parse-json/parse-json.md) | Parses |\n",
    "packages/fixture/src/index.ts":
        '// Re-exports only.\nexport { parseJson } from "./parse-json/parse-json.js";\nexport type { ParseJsonOptions } from "./parse-json/parse-json.type.js";\n',
    "packages/fixture/src/parse-json/parse-json.ts":
        'import type { ParseJsonOptions } from "./parse-json.type.js";\n\nexport function parseJson(options: ParseJsonOptions): string {\n    return options.text;\n}\n',
    "packages/fixture/src/parse-json/parse-json.type.ts":
        "export type ParseJsonOptions = { text: string };\n",
    "packages/fixture/src/parse-json/parse-json.test.ts": "export {};\n",
    "packages/fixture/src/parse-json/parse-json.md": "# parseJson\n",
};

/**
 * Checks the valid repository with some files replaced, added or left out.
 *
 * @param {Record<string, string | undefined>} [changes] Content by path. `undefined` leaves the file out.
 * @returns {ReturnType<typeof findRuleViolations>}
 */
function check(changes = {}) {
    const root = mkdtempSync(path.join(tmpdir(), "package-rules-"));
    try {
        for (const [name, content] of Object.entries({
            ...validFiles,
            ...changes,
        })) {
            if (content === undefined) continue;
            const file = path.join(root, name);
            mkdirSync(path.dirname(file), { recursive: true });
            writeFileSync(file, content);
        }
        return findRuleViolations(root);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
}

const functionFolder = "packages/fixture/src/parse-json/parse-json";

test("a package that follows every rule has no finding", () => {
    assert.deepEqual(check(), []);
});

test("an empty or missing packages folder has no finding", () => {
    const root = mkdtempSync(path.join(tmpdir(), "package-rules-"));
    try {
        assert.deepEqual(findRuleViolations(root), []);
        mkdirSync(path.join(root, "packages"));
        assert.deepEqual(findRuleViolations(root), []);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("a function folder without its test file is a layout finding", () => {
    assert.deepEqual(check({ [`${functionFolder}.test.ts`]: undefined }), [
        {
            rule: "layout",
            file: `${functionFolder}.test.ts`,
            message: "the function folder has no such file",
        },
    ]);
});

test("a function that exports a type needs its type file", () => {
    const findings = check({
        [`${functionFolder}.type.ts`]: undefined,
        [`${functionFolder}.ts`]:
            "export type ParseJsonOptions = { text: string };\nexport function parseJson(options: ParseJsonOptions): string {\n    return options.text;\n}\n",
    });
    assert.deepEqual(
        findings.map(({ rule, file }) => [rule, file]),
        [["layout", `${functionFolder}.type.ts`]],
    );
});

test("a function without a guide is a guide finding", () => {
    const findings = check({ [`${functionFolder}.md`]: undefined });
    assert.deepEqual(
        findings.map(({ rule, file }) => [rule, file]),
        [["guide", `${functionFolder}.ts`]],
    );
});

test("a function without a FUNCTIONS.md row is a functions-row finding", () => {
    const findings = check({
        "packages/fixture/FUNCTIONS.md": "| Function | Use |\n| --- | --- |\n",
    });
    assert.deepEqual(
        findings.map(({ rule, message }) => [rule, message]),
        [["functions-row", "parseJson has no row in FUNCTIONS.md"]],
    );
});

test("a heading in FUNCTIONS.md counts as a row, and a type needs none", () => {
    assert.deepEqual(
        check({ "packages/fixture/FUNCTIONS.md": "## `parseJson`\n" }),
        [],
    );
});

test("logic in the entry is a barrel finding", () => {
    const findings = check({
        "packages/fixture/src/index.ts": `${validFiles["packages/fixture/src/index.ts"]}export const version = "1";\n`,
    });
    assert.deepEqual(
        findings.map(({ rule, file }) => [rule, file]),
        [["barrel", "packages/fixture/src/index.ts"]],
    );
});

test("export * and a default export are barrel findings", () => {
    const findings = check({
        "packages/fixture/src/index.ts":
            'export * from "./parse-json/parse-json.js";\nexport default 1;\n',
        "packages/fixture/src/area/index.ts": 'export * from "./x/x.js";\n',
    });
    assert.deepEqual(
        findings.map(({ rule, file }) => [rule, file]),
        [
            ["barrel", "packages/fixture/src/area/index.ts"],
            ["barrel", "packages/fixture/src/index.ts"],
        ],
    );
});
