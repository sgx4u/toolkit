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
 * @param {Record<string, unknown>} [fields] More fields of the fixture package's manifest.
 * @param {Record<string, string>} [moreFiles] More files of the fixture repository.
 * @returns {Promise<{ functions: string, readme: string | undefined, problems: string[] }>}
 */
async function build(readme, fields, moreFiles) {
    const root = mkdtempSync(path.join(tmpdir(), "function-index-"));
    try {
        for (const [name, content] of Object.entries({
            ...files,
            ...moreFiles,
            "packages/fixture/package.json": JSON.stringify({
                ...manifest,
                ...fields,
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

test("FUNCTIONS.md lists a function of two entries once", async () => {
    const { functions } = await build(
        undefined,
        {
            exports: {
                ...manifest.exports,
                "./add": { "@sgx4u/source": "./src/add.ts" },
            },
        },
        {
            "packages/fixture/src/add.ts":
                'export { addOne } from "./add-one/add-one.js";\n',
        },
    );

    assert.equal(functions.match(/^\| \[`addOne`/gm)?.length, 1);
});

test("FUNCTIONS.md mentions a type file only when a function has one", async () => {
    const without = await build();
    const withType = await build(undefined, undefined, {
        "packages/fixture/src/add-one/add-one.type.ts": "export type A = 1;\n",
    });

    assert.doesNotMatch(without.functions, /type file/);
    assert.match(
        withType.functions,
        /and the type file beside it documents each argument\./,
    );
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

test("the README links to the release branch when the manifest names the repository", async () => {
    const { functions, readme } = await build(
        [
            "[the list](https://github.com/sgx4u/toolkit/blob/develop/packages/fixture/FUNCTIONS.md)",
            "[an older major](https://github.com/sgx4u/toolkit/blob/release/fixture/v2/packages/fixture/package.json)",
            "[the folder](https://github.com/sgx4u/toolkit/tree/develop/packages/fixture)",
            "[a root file](https://github.com/sgx4u/toolkit/blob/develop/LICENSE)",
            "[another library](https://github.com/sgx4u/toolkit/blob/develop/packages/fixture-two/README.md)",
            "",
            '<h2 id="functions">Functions</h2>',
            "",
            "- [`addOne`](./old.md) — old text",
            "- [`takeTwo`](./old.md)",
            "",
        ].join("\n"),
        {
            version: "3.1.0",
            repository: {
                type: "git",
                url: "git+https://github.com/sgx4u/toolkit.git",
                directory: "packages/fixture",
            },
        },
    );
    const release =
        "https://github.com/sgx4u/toolkit/blob/release/fixture/v3/packages/fixture";

    assert.ok(
        readme?.includes(
            `- [\`addOne\`](${release}/src/add-one/add-one.ts) — Adds one to a number.\n`,
        ),
    );
    assert.ok(readme?.includes(`[the list](${release}/FUNCTIONS.md)`));
    assert.ok(readme?.includes(`[an older major](${release}/package.json)`));
    assert.ok(
        readme?.includes(
            "[the folder](https://github.com/sgx4u/toolkit/tree/release/fixture/v3/packages/fixture)",
        ),
    );
    assert.ok(
        readme?.includes(
            "[a root file](https://github.com/sgx4u/toolkit/blob/develop/LICENSE)",
        ),
    );
    assert.ok(
        readme?.includes(
            "[another library](https://github.com/sgx4u/toolkit/blob/develop/packages/fixture-two/README.md)",
        ),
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
