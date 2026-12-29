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
        "| Function | Use |\n| --- | --- |\n| [`parseJson`](./src/parse-json/parse-json.ts) | Parses |\n",
    "packages/fixture/src/index.ts":
        '// Re-exports only.\nexport { parseJson } from "./parse-json/parse-json.js";\nexport type { ParseJsonOptions } from "./parse-json/parse-json.type.js";\n',
    "packages/fixture/src/parse-json/parse-json.ts":
        'import type { ParseJsonOptions } from "./parse-json.type.js";\n\n/**\n * Returns the text.\n *\n * @example\n * parseJson({ text: "1" }) // "1"\n * @see {@link ParseJsonOptions} for the options.\n */\nexport function parseJson(options: ParseJsonOptions): string {\n    return options.text;\n}\n',
    "packages/fixture/src/parse-json/parse-json.type.ts":
        "export type ParseJsonOptions = { text: string };\n",
    "packages/fixture/src/parse-json/parse-json.test.ts": "export {};\n",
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
            'export type ParseJsonOptions = { text: string };\n/**\n * Returns the text.\n *\n * @example\n * parseJson({ text: "1" })\n */\nexport function parseJson(options: ParseJsonOptions): string {\n    return options.text;\n}\n',
    });
    assert.deepEqual(
        findings.map(({ rule, file }) => [rule, file]),
        [["layout", `${functionFolder}.type.ts`]],
    );
});

const source =
    "export function parseJson(options: { text: string }): string {\n    return options.text;\n}\n";

/**
 * Checks a fixture function with the given JSDoc block above it.
 *
 * @param {string} doc The JSDoc block to put above the fixture function.
 * @returns {string[]} The messages of the jsdoc findings.
 */
function checkDoc(doc) {
    return check({ [`${functionFolder}.ts`]: `${doc}${source}` })
        .filter(({ rule }) => rule === "jsdoc")
        .map(({ message }) => message);
}

test("a function without a JSDoc block is a jsdoc finding", () => {
    assert.deepEqual(checkDoc(""), ["parseJson has no JSDoc above it"]);
});

test("a JSDoc block needs a summary and an example", () => {
    assert.deepEqual(checkDoc("/**\n * @returns The text.\n */\n"), [
        "parseJson has no JSDoc summary",
        "parseJson has no @example",
    ]);
});

test("a @see must name an export of the entry", () => {
    assert.deepEqual(
        checkDoc(
            '/**\n * Returns the text.\n *\n * @example\n * parseJson({ text: "1" })\n * @see {@link formatJson} for the reverse.\n */\n',
        ),
        ["parseJson has a @see to formatJson, which the entry does not export"],
    );
});

test("a generator function with a JSDoc block has no finding", () => {
    const source = validFiles[`${functionFolder}.ts`].replace(
        "export function",
        "export async function*",
    );
    assert.deepEqual(check({ [`${functionFolder}.ts`]: source }), []);
});

test("a class and a constant with a JSDoc block have no finding", () => {
    const doc = "/**\n * Holds text.\n *\n * @example\n * parseJson\n */\n";
    for (const declaration of ["class parseJson {}", "const parseJson = 1;"]) {
        const source = `${doc}export ${declaration}\n`;
        assert.deepEqual(check({ [`${functionFolder}.ts`]: source }), []);
    }
});

test("a guide file beside the function is a jsdoc finding", () => {
    assert.deepEqual(
        check({ [`${functionFolder}.md`]: "# parseJson\n" }).map(
            ({ rule, message }) => [rule, message],
        ),
        [
            [
                "jsdoc",
                "parseJson has a guide file; its JSDoc is its documentation",
            ],
        ],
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

test("a package without a src folder is a layout finding", () => {
    const withoutSource = Object.fromEntries(
        Object.keys(validFiles)
            .filter((name) => name.includes("/src/"))
            .map((name) => [name, undefined]),
    );
    assert.deepEqual(
        check(withoutSource).map(({ rule, file, message }) => [
            rule,
            file,
            message,
        ]),
        [["layout", "packages/fixture/src", "the package has no src folder"]],
    );
});

test("an export without a source condition is a layout finding", () => {
    const findings = check({
        "packages/fixture/package.json": JSON.stringify({
            name: "@sgx4u/fixture",
            exports: { ".": { import: "./dist/index.js" } },
        }),
    });
    assert.deepEqual(
        findings.map(({ rule, file, message }) => [rule, file, message]),
        [
            [
                "layout",
                "packages/fixture/package.json",
                'exports["."] has no "@sgx4u/source" condition, so its source cannot be checked',
            ],
        ],
    );
});

test("the toolkit package installs and lists exactly the published libraries", () => {
    const manifestFile = "packages/toolkit/package.json";
    const readmeFile = "packages/toolkit/README.md";

    assert.deepEqual(
        check({
            [manifestFile]: JSON.stringify({
                name: "@sgx4u/toolkit",
                dependencies: { "@sgx4u/fixture": "workspace:^" },
            }),
            [readmeFile]: "- [`@sgx4u/fixture`](https://example.com) — Parses.",
        }),
        [],
    );
    assert.deepEqual(
        check({
            [manifestFile]: JSON.stringify({
                name: "@sgx4u/toolkit",
                dependencies: { "@sgx4u/gone": "workspace:^" },
            }),
        }).map(({ file, message }) => `${file} ${message}`),
        [
            `${manifestFile} dependencies needs "@sgx4u/fixture": "workspace:^"`,
            `${manifestFile} @sgx4u/gone is not a published library`,
            `${readmeFile} @sgx4u/fixture is not in the list of libraries`,
        ],
    );
});
