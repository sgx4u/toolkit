/**
 * Checks the package generator templates without running the prompts.
 *
 * `tsconfigExtendsFor` is imported from the generator and substituted into
 * `tsconfig.json.hbs`, which is the value Plop inserts at render time.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { tsconfigExtendsFor } from "../turbo/generators/config.ts";

/**
 * @param {string} fileName
 */
function readTemplate(fileName) {
    return readFileSync(
        fileURLToPath(
            new URL(
                `../turbo/generators/templates/package/${fileName}`,
                import.meta.url,
            ),
        ),
        "utf8",
    );
}

/**
 * @param {"config" | "regular"} packageKind
 * @param {"universal" | "edge" | "node"} runtimeName
 */
function renderedTsconfigExtends(packageKind, runtimeName) {
    const template = readTemplate("tsconfig.json.hbs");
    assert.ok(template.includes("{{{tsconfigExtends}}}"));
    const rendered = template.replace(
        "{{{tsconfigExtends}}}",
        tsconfigExtendsFor(packageKind, runtimeName),
    );
    return JSON.parse(rendered).extends;
}

test("a generated library exports import and require, each with types", () => {
    const template = readTemplate("package.json.hbs");
    const importCondition =
        /"import"\s*:\s*\{\s*"types"\s*:\s*"\.\/dist\/index\.d\.ts"\s*,\s*"default"\s*:\s*"\.\/dist\/index\.js"\s*\}/;
    const requireCondition =
        /\{\{#unless \(eq packageKind "config"\)\}\},\s*"require"\s*:\s*\{\s*"types"\s*:\s*"\.\/dist\/index\.d\.cts"\s*,\s*"default"\s*:\s*"\.\/dist\/index\.cjs"\s*\}/;

    assert.match(template, importCondition);
    assert.match(template, requireCondition);
});

test("a generated package keeps version 0.0.0, including a private preset", () => {
    const template = readTemplate("package.json.hbs");
    const versionIndex = template.indexOf('"version": "0.0.0",');
    const privateIndex = template.indexOf('"private": true,');

    assert.notEqual(versionIndex, -1);
    assert.ok(versionIndex < privateIndex);
});

test("a universal library extends the library preset", () => {
    assert.equal(
        renderedTsconfigExtends("regular", "universal"),
        "@sgx4u/tsconfig/library.json",
    );
});

test("edge and Node libraries extend the library preset, then their runtime preset", () => {
    assert.deepEqual(renderedTsconfigExtends("regular", "edge"), [
        "@sgx4u/tsconfig/library.json",
        "@sgx4u/tsconfig/edge.json",
    ]);
    assert.deepEqual(renderedTsconfigExtends("regular", "node"), [
        "@sgx4u/tsconfig/library.json",
        "@sgx4u/tsconfig/node.json",
    ]);
});

test("a config preset extends only the Node preset", () => {
    assert.equal(
        renderedTsconfigExtends("config", "node"),
        "@sgx4u/tsconfig/node.json",
    );
});

test("a generated library scaffolds one folder per function", () => {
    const indexTemplate = readTemplate("src/index.ts.hbs");
    assert.match(
        indexTemplate,
        /export \{ packageIdentifier \} from "\.\/package-identifier\/package-identifier\.js";/,
    );
    assert.match(
        indexTemplate,
        /export type \{ PackageIdentifier \} from "\.\/package-identifier\/package-identifier\.type\.js";/,
    );

    const implementation = readTemplate(
        "src/package-identifier/package-identifier.ts.hbs",
    );
    assert.match(implementation, /@returns/);
    assert.match(implementation, /@remarks/);
    assert.match(implementation, /@example/);
    assert.match(implementation, /: PackageIdentifier/);
    assert.match(
        implementation,
        /Returns the public package name `@sgx4u\/\{\{packageName\}\}`/,
    );

    const typesTemplate = readTemplate(
        "src/package-identifier/package-identifier.type.ts.hbs",
    );
    assert.match(typesTemplate, /export type PackageIdentifier = string;/);

    const testTemplate = readTemplate(
        "src/package-identifier/package-identifier.test.ts.hbs",
    );
    assert.match(testTemplate, /type PackageIdentifier/);

    const guide = readTemplate(
        "src/package-identifier/package-identifier.md.hbs",
    );
    assert.match(guide, /## Import/);
    assert.match(guide, /## Signature/);
    assert.match(guide, /## Parameters/);
    assert.doesNotMatch(guide, /## Accepted inputs/);
    assert.match(
        guide,
        /packageIdentifier\(\);\n\/\/ "@sgx4u\/\{\{packageName\}\}"/,
    );
    assert.match(guide, /## Examples/);
    assert.match(guide, /## Edge cases/);
    assert.doesNotMatch(guide, /## Related/);

    const functionReference = readTemplate("FUNCTIONS.md.hbs");
    assert.match(
        functionReference,
        /\[`packageIdentifier`\]\(\.\/src\/package-identifier\/package-identifier\.md\)/,
    );
    assert.match(
        functionReference,
        /Returns the public package name `@sgx4u\/\{\{packageName\}\}`/,
    );

    const manifest = readTemplate("package.json.hbs");
    assert.match(manifest, /"!src\/\*\*\/\*\.test\.ts"/);
    assert.match(manifest, /"!src\/\*\*\/\*\.md"/);

    const readme = readTemplate("README.md.hbs");
    assert.match(
        readme,
        /\]\(\.\/src\/package-identifier\/package-identifier\.md\)/,
    );
});

test("a generated function folder has no barrel index", () => {
    assert.throws(
        () => readTemplate("src/package-identifier/index.ts.hbs"),
        /ENOENT/,
    );
});

/**
 * Renders the package template's `{{#if (eq ...)}}` and `{{#unless (eq ...)}}`
 * blocks, then its `{{name}}` tokens. The blocks in `package.json.hbs` are
 * not nested, so the first match of each block is the whole block.
 *
 * @param {string} template
 * @param {Record<string, string>} answers
 */
function renderPackageTemplate(template, answers) {
    const blockPattern =
        /\{\{#if \(eq (\w+) "([^"]+)"\)\}\}([\s\S]*?)\{\{\/if\}\}|\{\{#unless \(eq (\w+) "([^"]+)"\)\}\}([\s\S]*?)\{\{\/unless\}\}/g;
    const withoutBlocks = template.replace(
        blockPattern,
        (
            _match,
            ifKey,
            ifValue,
            ifBody,
            unlessKey,
            unlessValue,
            unlessBody,
        ) => {
            if (ifKey) {
                return answers[ifKey] === ifValue ? ifBody : "";
            }
            return answers[unlessKey] === unlessValue ? "" : unlessBody;
        },
    );
    return withoutBlocks.replace(/\{\{(\w+)\}\}/g, (_match, name) => {
        const value = answers[name];
        assert.equal(typeof value, "string", name);
        return value;
    });
}

test("a generated manifest is valid for each kind and runtime", () => {
    const template = readTemplate("package.json.hbs");
    const vitestConfig = readTemplate("vitest.config.ts.hbs");
    assert.match(vitestConfig, /lines: 90/);
    assert.match(vitestConfig, /branches: 84/);

    const cases = [
        {
            packageKind: "regular",
            runtimeName: "universal",
            packageDirectory: "packages/example",
        },
        {
            packageKind: "regular",
            runtimeName: "edge",
            packageDirectory: "packages/example",
        },
        {
            packageKind: "regular",
            runtimeName: "node",
            packageDirectory: "packages/example",
        },
        {
            packageKind: "config",
            runtimeName: "node",
            packageDirectory: "packages/config/example",
        },
    ];

    for (const answers of cases) {
        const manifest = JSON.parse(
            renderPackageTemplate(template, {
                ...answers,
                packageName: "example",
            }),
        );
        assert.equal(manifest.name, "@sgx4u/example");
        assert.equal(manifest.version, "0.0.0");
        assert.equal(manifest.scripts.test, "vitest run --coverage");
        assert.ok(
            manifest.devDependencies["@vitest/coverage-v8"] === "catalog:",
        );
        // sherif rejects a manifest whose devDependencies are out of order.
        const devDependencyNames = Object.keys(manifest.devDependencies);
        assert.deepEqual(
            devDependencyNames,
            [...devDependencyNames].sort(),
            `${answers.packageKind} ${answers.runtimeName}`,
        );

        if (answers.packageKind === "config") {
            assert.equal(manifest.private, true);
            assert.equal(manifest.license, undefined);
            assert.equal(manifest.sideEffects, undefined);
            assert.equal(manifest.files, undefined);
            assert.equal(manifest.main, undefined);
            assert.equal(manifest.exports["."].require, undefined);
            assert.equal(manifest.scripts["check:package"], undefined);
            assert.equal(manifest["size-limit"], undefined);
            assert.equal(manifest.engines, undefined);
            assert.equal(manifest.devDependencies["@types/node"], "catalog:");
            continue;
        }

        assert.equal(manifest.sideEffects, false);
        assert.ok(manifest.files.includes("FUNCTIONS.md"));
        assert.ok(manifest.files.includes("!src/**/*.md"));
        assert.equal(manifest.private, undefined);
        assert.equal(manifest.license, "MIT");
        assert.deepEqual(manifest.engines, { node: ">=22.12" });
        assert.equal(
            manifest.scripts["check:package"],
            "publint && attw --pack . && size-limit --config ./size-limit.config.js",
        );
        assert.equal(manifest.exports["."].import.types, "./dist/index.d.ts");
        assert.equal(manifest.exports["."].require.types, "./dist/index.d.cts");
        // The size budget lives in size-limit.config.js, not in the manifest.
        assert.equal(manifest["size-limit"], undefined);
        assert.equal(manifest.devDependencies["size-limit"], "catalog:");
        assert.equal(
            manifest.devDependencies["@size-limit/preset-small-lib"],
            "catalog:",
        );
        if (answers.runtimeName === "node") {
            assert.equal(manifest.devDependencies["@types/node"], "catalog:");
        } else {
            assert.equal(manifest.devDependencies["@types/node"], undefined);
        }
    }
});

test("a generated library declares its size budget in size-limit.config.js", async () => {
    // The template has no handlebars tokens, so it is the config file itself.
    const template = readFileSync(
        fileURLToPath(
            new URL(
                "../turbo/generators/templates/library/size-limit.config.js.hbs",
                import.meta.url,
            ),
        ),
        "utf8",
    );
    assert.doesNotMatch(template, /\{\{/);
    const config = await import(
        `data:text/javascript,${encodeURIComponent(template)}`
    );
    assert.deepEqual(
        config.default.map((entry) => entry.name),
        ["packageIdentifier", "root"],
    );
    assert.ok(
        config.default.every(
            (entry) => entry.limit === "0.5 kB" && entry.brotli === true,
        ),
    );

    // The generator adds that file for a library only, because a private
    // config preset has no size budget.
    const generator = readFileSync(
        fileURLToPath(
            new URL("../turbo/generators/config.ts", import.meta.url),
        ),
        "utf8",
    );
    assert.match(
        generator,
        /path: "\{\{ turbo\.paths\.root \}\}\/\{\{ packageDirectory \}\}\/size-limit\.config\.js"/,
    );
    assert.match(
        generator,
        /templateFile: "templates\/library\/size-limit\.config\.js\.hbs"/,
    );
});
