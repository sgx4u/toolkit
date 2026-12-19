/**
 * Renders the package generator templates into memory and checks the parts an
 * edit to a template could break, without running the prompts.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { tsconfigExtendsFor } from "../turbo/generators/config.ts";

/**
 * Reads a generator template file.
 *
 * @param {string} fileName Path below `turbo/generators/templates`.
 */
function readTemplate(fileName) {
    return readFileSync(
        fileURLToPath(
            new URL(
                `../turbo/generators/templates/${fileName}`,
                import.meta.url,
            ),
        ),
        "utf8",
    );
}

/**
 * Renders `{{#if (eq ...)}}` and `{{#unless (eq ...)}}` blocks (not nested),
 * then `{{name}}` and `{{{name}}}` tokens.
 *
 * @param {string} template
 * @param {Record<string, string>} answers
 */
function render(template, answers) {
    const blockPattern =
        /\{\{#(if|unless) \(eq (\w+) "([^"]+)"\)\}\}([\s\S]*?)\{\{\/\1\}\}/g;
    return template
        .replace(blockPattern, (_match, kind, key, value, body) =>
            (answers[key] === value) === (kind === "if") ? body : "",
        )
        .replace(/\{\{\{?(\w+)\}?\}\}/g, (_match, name) => {
            assert.equal(typeof answers[name], "string", name);
            return answers[name];
        });
}

/**
 * Renders the tsconfig template and returns its `extends` field.
 *
 * @param {"config" | "regular"} packageKind
 * @param {"universal" | "node"} runtimeName
 */
function renderedTsconfigExtends(packageKind, runtimeName) {
    return JSON.parse(
        render(readTemplate("package/tsconfig.json.hbs"), {
            tsconfigExtends: tsconfigExtendsFor(packageKind, runtimeName),
        }),
    ).extends;
}

/**
 * Renders the package.json template and parses it.
 *
 * @param {"config" | "regular"} packageKind
 * @param {"universal" | "node"} runtimeName
 */
function renderedManifest(packageKind, runtimeName) {
    return JSON.parse(
        render(readTemplate("package/package.json.hbs"), {
            packageKind,
            runtimeName,
            packageName: "multi-word-name",
            packageDirectory: `${packageKind === "config" ? "config" : "packages"}/multi-word-name`,
        }),
    );
}

test("tsconfig extends the right preset for each runtime", () => {
    assert.equal(
        renderedTsconfigExtends("regular", "universal"),
        "@sgx4u/tsconfig/library.json",
    );
    assert.deepEqual(renderedTsconfigExtends("regular", "node"), [
        "@sgx4u/tsconfig/library.json",
        "@sgx4u/tsconfig/node.json",
    ]);
    assert.equal(
        renderedTsconfigExtends("config", "node"),
        "@sgx4u/tsconfig/node.json",
    );
});

for (const runtimeName of ["universal", "node"]) {
    test(`a ${runtimeName} library manifest has the export map, files, scripts and dependencies`, () => {
        const manifest = renderedManifest("regular", runtimeName);

        assert.equal(manifest.name, "@sgx4u/multi-word-name");
        assert.equal(manifest.version, "1.0.0");
        assert.equal(manifest.private, undefined);
        assert.deepEqual(manifest.exports["."], {
            "@sgx4u/source": "./src/index.ts",
            import: {
                types: "./dist/index.d.ts",
                default: "./dist/index.js",
            },
            require: {
                types: "./dist/index.d.cts",
                default: "./dist/index.cjs",
            },
        });
        assert.deepEqual(manifest.files, [
            "dist",
            "src",
            "!src/**/*.test.ts",
            "README.md",
            "FUNCTIONS.md",
            "CHANGELOG.md",
        ]);
        assert.equal(manifest.scripts.test, "vitest run --coverage");
        assert.equal(
            manifest.scripts["check:package"],
            "publint && attw --pack . && node ../../scripts/check-size-budget.mjs",
        );
        assert.equal(
            manifest.devDependencies["@sgx4u/tsconfig"],
            "workspace:*",
        );
        assert.equal(manifest.devDependencies["size-limit"], "catalog:");
        assert.equal(manifest.devDependencies["publint"], "catalog:");
        assert.equal(
            manifest.devDependencies["@types/node"],
            runtimeName === "node" ? "catalog:" : undefined,
        );
        // sherif rejects a manifest whose devDependencies are out of order.
        const names = Object.keys(manifest.devDependencies);
        assert.deepEqual(names, [...names].sort());
    });
}

test("a config preset manifest is private and has no publish fields", () => {
    const manifest = renderedManifest("config", "node");

    assert.equal(manifest.private, true);
    assert.equal(manifest.files, undefined);
    assert.equal(manifest.exports["."].require, undefined);
    assert.equal(manifest.scripts["check:package"], undefined);
    assert.equal(manifest.devDependencies["@types/node"], "catalog:");
    const names = Object.keys(manifest.devDependencies);
    assert.deepEqual(names, [...names].sort());
});

test("the generated names follow a multi-word package name", () => {
    const answers = {
        packageName: "multi-word-name",
        ownerHandle: "someone",
        runtimeName: "universal",
        packageKind: "regular",
    };
    const implementation = render(
        readTemplate(
            "package/src/package-identifier/package-identifier.ts.hbs",
        ),
        answers,
    );
    const test = render(
        readTemplate(
            "package/src/package-identifier/package-identifier.test.ts.hbs",
        ),
        answers,
    );

    assert.match(implementation, /return "@sgx4u\/multi-word-name";/);
    assert.match(test, /toBe\("@sgx4u\/multi-word-name"\)/);
});

test("the size budget template is a valid config for the sample function", async () => {
    const template = readTemplate("library/size-limit.config.js.hbs");
    const config = await import(
        `data:text/javascript,${encodeURIComponent(template)}`
    );

    assert.deepEqual(
        config.default.map((entry) => entry.name),
        ["packageIdentifier", "root"],
    );
});

test("the package template has no guide file and lists the function by its source", () => {
    assert.throws(() =>
        readTemplate(
            "package/src/package-identifier/package-identifier.md.hbs",
        ),
    );
    const answers = {
        packageName: "multi-word-name",
        packageDirectory: "packages/multi-word-name",
        ownerHandle: "someone",
        runtimeName: "universal",
        packageKind: "regular",
    };
    // The README template branches on single-quoted `eq`, which render() does
    // not handle, so take the library branch by hand.
    const readme = render(
        readTemplate("package/README.md.hbs").split("{{else}}")[1],
        answers,
    );

    assert.match(
        readme,
        /^- \[`packageIdentifier`\]\(https:\/\/github\.com\/sgx4u\/toolkit\/blob\/release\/multi-word-name\/v1\/packages\/multi-word-name\/src\/package-identifier\/package-identifier\.ts\) — Returns the public package name `@sgx4u\/multi-word-name`\.$/m,
    );
    assert.doesNotMatch(readme, /src\/[^)]*\.md\)|guide/);
});
