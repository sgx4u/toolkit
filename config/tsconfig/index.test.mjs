import assert from "node:assert/strict";
import {
    existsSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

/**
 * @param {string} fileName
 */
function readPreset(fileName) {
    return JSON.parse(readFileSync(new URL(fileName, import.meta.url), "utf8"));
}

test("base.json is the strict ESM baseline", () => {
    const base = readPreset("./base.json");
    assert.deepEqual(base.compilerOptions.lib, ["ES2022"]);
    assert.deepEqual(base.compilerOptions.types, []);
    assert.deepEqual(base.compilerOptions.customConditions, ["@sgx4u/source"]);
    assert.equal(base.compilerOptions.strict, true);
    assert.equal(base.compilerOptions.module, "NodeNext");
});

test("library.json adds declaration settings on top of the baseline", () => {
    const library = readPreset("./library.json");
    assert.equal(library.extends, "./base.json");
    assert.equal(library.compilerOptions.isolatedDeclarations, true);
    assert.equal(library.compilerOptions.declaration, true);
    assert.equal("lib" in library.compilerOptions, false);
    assert.equal("types" in library.compilerOptions, false);
});

test("node.json selects Node types and inherits lib from the baseline", () => {
    const node = readPreset("./node.json");
    assert.equal(node.extends, "./base.json");
    assert.deepEqual(node.compilerOptions.types, ["node"]);
    assert.equal("lib" in node.compilerOptions, false);
});

test("edge.json adds the WebWorker library and inherits types from the baseline", () => {
    const edge = readPreset("./edge.json");
    assert.equal(edge.extends, "./base.json");
    assert.deepEqual(edge.compilerOptions.lib, ["ES2022", "WebWorker"]);
    assert.equal("types" in edge.compilerOptions, false);
});

test("preset paths resolve through the package exports", () => {
    for (const specifier of [
        "@sgx4u/tsconfig/base.json",
        "@sgx4u/tsconfig/library.json",
        "@sgx4u/tsconfig/node.json",
        "@sgx4u/tsconfig/edge.json",
    ]) {
        const resolved = import.meta.resolve(specifier);
        assert.equal(resolved.startsWith("file:"), true, specifier);
        assert.equal(existsSync(new URL(resolved)), true, specifier);
    }
});

const presetDirectory = path.dirname(fileURLToPath(import.meta.url));

/**
 * Resolves a tsconfig the way `tsc` does, including `extends`, and returns
 * the options TypeScript would use, plus every problem it reports with them.
 * An unknown option name, a bad value, and an option the installed
 * TypeScript has removed all show up as problems. A preset has no `include`,
 * so the "no inputs" error is expected and dropped.
 *
 * @param {string} configPath Absolute path to a tsconfig file.
 */
function resolveTsconfig(configPath) {
    const { config, error } = ts.readConfigFile(configPath, ts.sys.readFile);
    assert.equal(error, undefined, configPath);

    const parsed = ts.parseJsonConfigFileContent(
        config,
        ts.sys,
        path.dirname(configPath),
        undefined,
        configPath,
    );

    const noInputsCode = 18003;
    const program = ts.createProgram({
        rootNames: [],
        options: parsed.options,
    });
    const problems = [
        ...parsed.errors.filter(
            (diagnostic) => diagnostic.code !== noInputsCode,
        ),
        ...program.getOptionsDiagnostics(),
    ].map((diagnostic) =>
        ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
    );

    return { options: parsed.options, problems };
}

/**
 * @param {string} fileName
 */
function resolvePreset(fileName) {
    return resolveTsconfig(path.join(presetDirectory, fileName));
}

test("every preset is accepted by the installed TypeScript", () => {
    for (const fileName of [
        "base.json",
        "library.json",
        "node.json",
        "edge.json",
    ]) {
        assert.deepEqual(resolvePreset(fileName).problems, [], fileName);
    }
});

test("base.json resolves to the strict ESM baseline the README lists", () => {
    const { options } = resolvePreset("base.json");
    assert.equal(options.target, ts.ScriptTarget.ES2022);
    assert.equal(options.module, ts.ModuleKind.NodeNext);
    assert.equal(options.moduleResolution, ts.ModuleResolutionKind.NodeNext);
    assert.deepEqual(options.lib, ["lib.es2022.d.ts"]);
    assert.deepEqual(options.types, []);
    assert.deepEqual(options.customConditions, ["@sgx4u/source"]);
    for (const flag of [
        "strict",
        "noUncheckedIndexedAccess",
        "noImplicitOverride",
        "noImplicitReturns",
        "noFallthroughCasesInSwitch",
        "verbatimModuleSyntax",
        "isolatedModules",
    ]) {
        assert.equal(options[flag], true, flag);
    }
});

test("library.json adds the declaration and optional-property flags", () => {
    const { options } = resolvePreset("library.json");
    for (const flag of [
        "declaration",
        "declarationMap",
        "sourceMap",
        "isolatedDeclarations",
        "exactOptionalPropertyTypes",
    ]) {
        assert.equal(options[flag], true, flag);
    }
    assert.deepEqual(options.lib, ["lib.es2022.d.ts"]);
    assert.deepEqual(options.types, []);
});

test("edge.json and node.json resolve their lib and types", () => {
    assert.deepEqual(resolvePreset("edge.json").options.lib, [
        "lib.es2022.d.ts",
        "lib.webworker.d.ts",
    ]);
    assert.deepEqual(resolvePreset("edge.json").options.types, []);
    assert.deepEqual(resolvePreset("node.json").options.types, ["node"]);
    assert.deepEqual(resolvePreset("node.json").options.lib, [
        "lib.es2022.d.ts",
    ]);
});

test("an edge library extends library.json then edge.json, as the README shows", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "sgx4u-tsconfig-"));
    try {
        const configPath = path.join(directory, "tsconfig.json");
        writeFileSync(
            configPath,
            JSON.stringify({
                extends: [
                    path.join(presetDirectory, "library.json"),
                    path.join(presetDirectory, "edge.json"),
                ],
            }),
        );
        const { options, problems } = resolveTsconfig(configPath);

        assert.deepEqual(problems, []);
        assert.deepEqual(options.lib, [
            "lib.es2022.d.ts",
            "lib.webworker.d.ts",
        ]);
        assert.equal(options.isolatedDeclarations, true);
        assert.equal(options.exactOptionalPropertyTypes, true);
        assert.equal(options.strict, true);
    } finally {
        rmSync(directory, { recursive: true, force: true });
    }
});
