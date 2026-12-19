/**
 * Builds the function lists of a small fixture repository in a temporary
 * folder and checks what would be written.
 */

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { buildFunctionIndexes } from "./function-index.mjs";

const manifest = {
    name: "@sgx4u/fixture",
    exports: { ".": { "@sgx4u/source": "./src/index.ts" } },
};

const files = {
    "packages/fixture/FUNCTIONS.md": "",
    "packages/fixture/src/index.ts":
        'export { takeTwo } from "./take-two/take-two.js";\nexport { addOne } from "./add-one/add-one.js";\n',
    "packages/fixture/src/add-one/add-one.ts":
        "/**\n * Adds one to\n * a number.\n *\n * Zero gives one.\n *\n * @example\n * addOne(1) // 2\n */\nexport function addOne(value: number): number;\nexport function addOne(value: number): number {\n    return value + 1;\n}\n",
    "packages/fixture/src/take-two/take-two.ts":
        "/**\n * Returns `a | b`.\n * @example\n * takeTwo()\n */\nexport function takeTwo(): number {\n    return 2;\n}\n",
};

/**
 * Builds the function lists of a fixture package.
 *
 * @param {string} [readme] The fixture package's README, when it has one.
 * @param {string} [homepage] The `homepage` of the fixture package's manifest, when it has one.
 * @returns {Promise<{ functions: string, readme: string | undefined, problems: string[] }>}
 */
async function build(readme, homepage) {
    const root = mkdtempSync(path.join(tmpdir(), "function-index-"));
    try {
        for (const [name, content] of Object.entries({
            ...files,
            "packages/fixture/package.json": JSON.stringify({
                ...manifest,
                ...(homepage === undefined ? {} : { homepage }),
            }),
            ...(readme === undefined
                ? {}
                : { "packages/fixture/README.md": readme }),
        })) {
            const file = path.join(root, name);
            mkdirSync(path.dirname(file), { recursive: true });
            writeFileSync(file, content);
        }
        const result = await buildFunctionIndexes(root);
        const directory = path.join(root, "packages", "fixture");
        return {
            functions: result.files[path.join(directory, "FUNCTIONS.md")],
            readme: result.files[path.join(directory, "README.md")],
            problems: result.problems,
        };
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
}

test("FUNCTIONS.md has one row per function, in name order, from the JSDoc summary", async () => {
    const { functions, problems } = await build();
    const rows = functions
        .split("\n")
        .filter((line) => line.startsWith("| [`"))
        .map((line) => line.replace(/\s+/g, " "));

    assert.deepEqual(rows, [
        "| [`addOne`](./src/add-one/add-one.ts) | Adds one to a number. |",
        String.raw`| [` +
            "`takeTwo`" +
            String.raw`](./src/take-two/take-two.ts) | Returns ` +
            "`a \\| b`" +
            ". |",
    ]);
    assert.deepEqual(problems, []);
});

test("the README function lines get their link and summary", async () => {
    const { readme, problems } = await build(
        '<h2 id="functions">Functions</h2>\n\n- [`addOne`](./old.md) — old text\n- [`takeTwo`](./old.md)\n\n<h2 id="license">License</h2>\n\n- [`addOne`](./kept.md) — outside the section\n',
    );

    assert.match(
        readme ?? "",
        /- \[`addOne`\]\(\.\/src\/add-one\/add-one\.ts\) — Adds one to a number\.\n- \[`takeTwo`\]\(\.\/src\/take-two\/take-two\.ts\) — Returns `a \| b`\.\n/,
    );
    assert.match(readme ?? "", /\(\.\/kept\.md\) — outside the section/);
    assert.deepEqual(problems, []);
});

test("the README function lines link to GitHub when the manifest has a homepage", async () => {
    const { functions, readme } = await build(
        '<h2 id="functions">Functions</h2>\n\n- [`addOne`](./old.md) — old text\n- [`takeTwo`](./old.md)\n',
        "https://github.com/sgx4u/toolkit/tree/develop/packages/fixture",
    );

    assert.match(
        readme ?? "",
        /- \[`addOne`\]\(https:\/\/github\.com\/sgx4u\/toolkit\/blob\/develop\/packages\/fixture\/src\/add-one\/add-one\.ts\) — Adds one to a number\.\n/,
    );
    assert.match(functions, /\(\.\/src\/add-one\/add-one\.ts\)/);
});

test("a function missing from the README list, an unknown name and a repeat are problems", async () => {
    const { problems } = await build(
        '<h2 id="functions">Functions</h2>\n\n- [`addOne`](./a.ts) — a\n- [`addOne`](./a.ts) — a\n- [`gone`](./g.ts) — g\n',
    );

    assert.deepEqual(problems, [
        "@sgx4u/fixture README.md: addOne is listed twice",
        "@sgx4u/fixture README.md: gone is listed but is not an export",
        "@sgx4u/fixture README.md: takeTwo is not in the list of functions",
    ]);
});

test("a README without a functions section is a problem", async () => {
    const { problems } = await build("# Fixture\n\nNo list here.\n");

    assert.deepEqual(problems, [
        '@sgx4u/fixture README.md: there is no <h2 id="functions"> section',
    ]);
});
