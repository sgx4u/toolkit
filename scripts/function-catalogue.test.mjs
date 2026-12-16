import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
    readCatalogue,
    renderCatalogue,
    replaceFunctionsBlock,
    updateFunctionCatalogues,
} from "./function-catalogue.mjs";

const functions = `# Function reference

## Checks

| Function | Parameters | Returns | Description |
| -------- | ---------- | ------- | ----------- |
| [\`isThing\`](./src/is-thing/is-thing.md) | \`value: unknown\` | \`boolean\` | Reports whether \`value\` is a thing. |
| [\`isThing\`](./src/is-thing/is-thing.md) | \`{ value: unknown }\` | \`boolean\` | Reports whether \`value\` is a thing. |
| \`orThing\` | \`a \\| b\` | \`string \\| undefined\` | Returns \`a \\| b\`. |

## \`createThing\`

\`\`\`ts
function createThing(): ThingType;
\`\`\`

### \`locale\`

| Option | Description |
| ------ | ----------- |
| \`locale\` | Not an export. |
`;

test("rows are read once per export, with escaped pipes kept in a cell", () => {
    const entries = readCatalogue(functions);
    assert.deepEqual(
        entries.map((entry) => [entry.heading, entry.name, entry.description]),
        [
            ["Checks", "isThing", "Reports whether `value` is a thing."],
            ["Checks", "orThing", "Returns `a | b`."],
            ["`createThing`", "createThing", ""],
        ],
    );
    assert.equal(entries[0].link, "src/is-thing/is-thing.md");
    assert.equal(entries[1].link, undefined);
});

test("the catalogue links each guide from the manual folder and escapes pipes again", () => {
    const text = renderCatalogue(readCatalogue(functions), "thing");
    assert.match(
        text,
        /\[`isThing`\]\(\.\.\/\.\.\/\.\.\/packages\/thing\/src\/is-thing\/is-thing\.md\)/u,
    );
    assert.match(text, /Returns `a \\\| b`\./u);
    assert.match(text, /^### Checks$/mu);
});

test("a Subpath column becomes an import column", () => {
    const entries = readCatalogue(`| Function | Subpath | Description |
| -------- | ------- | ----------- |
| \`a\` | \`@x/y\` | A. |
| \`a\` | \`@x/y/z\` | A again. |
`);
    assert.deepEqual(
        entries.map((entry) => entry.subpath),
        ["@x/y", "@x/y/z"],
    );
    assert.match(renderCatalogue(entries, "y"), /Import from/u);
});

test("the block needs exactly one pair of markers", () => {
    assert.equal(replaceFunctionsBlock("no markers", "x"), undefined);
    const page =
        "a\n<!-- BEGIN GENERATED functions: x -->\nold\n<!-- END GENERATED functions -->\nb\n";
    const next = replaceFunctionsBlock(page, "new");
    assert.match(next, /\nnew\n\n<!-- END GENERATED functions -->\nb\n$/u);
    assert.equal(replaceFunctionsBlock(next, "new"), next);
});

test("check mode reports a stale page and a manual without a catalogue, and writes nothing", () => {
    const root = mkdtempSync(path.join(tmpdir(), "function-catalogue-"));
    for (const name of ["thing", "other"]) {
        mkdirSync(path.join(root, "packages", name, "src", "create-thing"), {
            recursive: true,
        });
        writeFileSync(
            path.join(root, "packages", name, "FUNCTIONS.md"),
            functions,
        );
        mkdirSync(path.join(root, "docs", "project", name), {
            recursive: true,
        });
    }
    writeFileSync(
        path.join(
            root,
            "packages",
            "thing",
            "src",
            "create-thing",
            "create-thing.md",
        ),
        "# `createThing`\n\nReturns a thing maker.\n",
    );
    const pageFile = path.join(
        root,
        "docs",
        "project",
        "thing",
        "03-functions.md",
    );
    const page =
        "<!-- BEGIN GENERATED functions: x -->\n<!-- END GENERATED functions -->\n";
    writeFileSync(pageFile, page);

    const checked = updateFunctionCatalogues({
        rootDirectory: root,
        check: true,
    });
    assert.deepEqual(checked, {
        problems: ["project/other/<nn>-functions.md is missing"],
        stale: ["project/thing/03-functions.md"],
    });
    assert.equal(readFileSync(pageFile, "utf8"), page);

    updateFunctionCatalogues({ rootDirectory: root, check: false });
    const written = readFileSync(pageFile, "utf8");
    assert.match(
        written,
        /\[`createThing`\]\(\.\.\/\.\.\/\.\.\/packages\/thing\/src\/create-thing\/create-thing\.md\) \| Returns a thing maker\./u,
    );
});
