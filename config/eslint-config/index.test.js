import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { definePackageConfig, defineRootConfig } from "./index.js";

const packageDirectory = path.dirname(fileURLToPath(import.meta.url));

/**
 * Lints source text with a config and returns the messages.
 *
 * @param {import("typescript-eslint").ConfigArray} config
 * @param {string} fileName Path inside the package that the text stands for.
 * @param {string} sourceText
 */
async function lintMessages(config, fileName, sourceText) {
    const eslint = new ESLint({
        cwd: packageDirectory,
        overrideConfigFile: true,
        // typescript-eslint and ESLint declare their config types differently.
        // @ts-expect-error Incompatible declarations in two libraries.
        overrideConfig: config,
    });
    const [result] = await eslint.lintText(sourceText, {
        filePath: path.join(packageDirectory, fileName),
    });

    return result?.messages ?? [];
}

/**
 * Lints source text with the package config of a runtime.
 *
 * @param {import("./types.d.ts").PackageRuntimeType} runtime
 * @param {string} sourceText
 * @param {string} [fileName]
 */
function lintPackage(runtime, sourceText, fileName = "src/probe.ts") {
    return lintMessages(
        definePackageConfig({ runtime, rootDir: packageDirectory }),
        fileName,
        sourceText,
    );
}

test("universal rejects Node built-ins with and without the node: prefix", async () => {
    for (const specifier of ["node:fs", "node:fs/promises", "fs"]) {
        const messages = await lintPackage(
            "universal",
            `import "${specifier}";\n`,
        );
        assert.deepEqual(
            messages.map((message) => message.ruleId),
            ["no-restricted-imports"],
            specifier,
        );
    }
});

test("node allows Node built-ins", async () => {
    const messages = await lintPackage("node", 'import "node:fs";\n');
    assert.deepEqual(messages, []);
});

test("every runtime rejects deep imports into another package", async () => {
    const messages = await lintPackage(
        "node",
        'import "@sgx4u/example/src/feature.js";\n',
    );
    assert.equal(messages.length, 1);
});

test("files next to the config get the node bans, even for universal", async () => {
    const messages = await lintPackage(
        "universal",
        'import "node:fs";\n',
        "tsdown.config.ts",
    );
    assert.deepEqual(messages, []);
});

test("an unused variable that starts with _ is allowed", async () => {
    const messages = await lintPackage(
        "node",
        "const _name = 1;\nexport function run(_argument: number) {}\n",
    );
    assert.deepEqual(messages, []);
});

test("an interface is rejected in favour of a type alias", async () => {
    const messages = await lintPackage(
        "node",
        "export interface Shape { size: number }\n",
    );
    assert.deepEqual(
        messages.map((message) => message.ruleId),
        ["@typescript-eslint/consistent-type-definitions"],
    );
});

test("the root config lints a root file and ignores package folders", async () => {
    const config = defineRootConfig({ rootDir: packageDirectory });

    assert.deepEqual(
        await lintMessages(config, "probe.ts", "export const value = 1;\n"),
        [],
    );
    const ignoredMessages = await lintMessages(
        config,
        "config/probe.ts",
        "export interface A { size: number }\n",
    );
    assert.ok(ignoredMessages.every((message) => message.ruleId === null));
});

test("a universal package may not load a Node built-in with import()", async () => {
    const messages = await lintPackage(
        "universal",
        'export const loadFileSystem = () => import("node:fs");\n',
    );

    assert.deepEqual(
        messages.map((message) => message.ruleId),
        ["no-restricted-syntax"],
    );
});

test("nodeFiles of a universal package may use Node, its other files may not", async () => {
    const config = definePackageConfig({
        runtime: "universal",
        rootDir: packageDirectory,
        nodeFiles: ["src/node.ts"],
    });
    const source =
        'import "node:fs";\nexport const load = () => import("node:net");\n';

    assert.deepEqual(await lintMessages(config, "src/node.ts", source), []);
    assert.equal(
        (await lintMessages(config, "src/index.ts", source)).length,
        2,
    );
});

test("the return that ends a function of several statements needs a blank line before it", async () => {
    const compact =
        "export function add(a: number): number {\n    const b = a + 1;\n    // Why.\n    return b;\n}\n";
    const allowed =
        "export function add(a: number): number {\n    if (a > 1) {\n        a += 1;\n        return a;\n    }\n\n    // Why.\n    return a;\n}\n";
    const ruleId = "layout/blank-lines";

    const [message, ...others] = await lintPackage("universal", compact);
    assert.equal(message?.ruleId, ruleId);
    assert.deepEqual(others, []);
    const { range, text } = message.fix ?? { range: [0, 0], text: "" };
    const fixed = compact.slice(0, range[0]) + text + compact.slice(range[1]);
    assert.ok(fixed.includes("a + 1;\n\n    // Why.\n    return b;"));

    assert.deepEqual(await lintPackage("universal", allowed), []);
    assert.deepEqual(
        await lintPackage("universal", compact, "src/probe.test.ts"),
        [],
    );
});

test("a type goes in its own import, and an array type is written with []", async () => {
    const messages = await lintPackage(
        "universal",
        'import { read, type ReadType } from "./read-file.js";\nexport const all: Array<ReadType> = read();\n',
    );

    assert.deepEqual(
        messages.map(({ ruleId }) => ruleId),
        ["layout/separate-type-import", "@typescript-eslint/array-type"],
    );
});

test("a block of several lines needs a blank line after it, except before its own kind", async () => {
    const source = (/** @type {string} */ gap) =>
        `export function count(a: number): void {\n    if (a > 1) {\n        a += 1;\n    }\n    if (a > 2) {\n        a += 1;\n    } // Why.\n${gap}    console.log(a);\n}\n`;

    const messages = await lintPackage("universal", source(""));
    assert.deepEqual(
        messages.map(({ ruleId, line }) => [ruleId, line]),
        [["layout/blank-lines", 8]],
    );
    const at = messages[0]?.fix?.range[0] ?? 0;
    assert.equal(
        `${source("").slice(0, at)}\n${source("").slice(at)}`,
        source("\n"),
    );
    assert.deepEqual(await lintPackage("universal", source("\n")), []);
});
