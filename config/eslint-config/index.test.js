import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ESLint } from "eslint";
import { definePackageConfig, defineRootConfig } from "./index.js";

/** @typedef {import("./types.d.ts").PackageRuntimeType} RuntimeType */

const packageDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(packageDirectory, "../..");

/**
 * @param {RuntimeType} runtime
 * @param {string} sourceText
 * @param {string} [fileName] Path inside the package that the text stands for.
 */
async function restrictedImportMessages(
    runtime,
    sourceText,
    fileName = "src/runtime-probe.ts",
) {
    const eslint = new ESLint({
        cwd: packageDirectory,
        overrideConfigFile: true,
        // typescript-eslint types its config objects without the index
        // signature that ESLint's own config type declares. The objects are
        // the same at run time, so only the types disagree.
        // @ts-expect-error Incompatible declarations in two libraries.
        overrideConfig: configForRuntime(runtime),
    });
    const results = await eslint.lintText(sourceText, {
        filePath: path.join(packageDirectory, fileName),
    });

    return results
        .flatMap((result) => result.messages)
        .filter(
            (message) =>
                message.ruleId === "no-restricted-imports" ||
                message.ruleId === "no-restricted-syntax",
        );
}

/**
 * @param {import("typescript-eslint").ConfigArray} configs
 * @param {string} rootDirectory
 */
function assertTsconfigRootDirectory(configs, rootDirectory) {
    const parserConfig = configs.find(
        (config) => config.languageOptions?.parser,
    );
    assert.ok(parserConfig?.languageOptions?.parserOptions);
    assert.equal(
        parserConfig.languageOptions.parserOptions.tsconfigRootDir,
        rootDirectory,
    );

    const lastConfig = configs.at(-1);
    assert.ok(lastConfig?.languageOptions?.parserOptions);
    assert.equal(lastConfig.files, undefined);
    assert.equal(
        lastConfig.languageOptions.parserOptions.tsconfigRootDir,
        rootDirectory,
    );

    for (const config of configs) {
        const parserOptions = config.languageOptions?.parserOptions;
        if (
            parserOptions == null ||
            (!Object.hasOwn(parserOptions, "project") &&
                !Object.hasOwn(parserOptions, "projectService"))
        ) {
            continue;
        }

        assert.equal(parserOptions.tsconfigRootDir, rootDirectory);
    }
}

test("universal rejects Node built-ins, including subpaths", async () => {
    for (const specifier of [
        "node:fs",
        "node:fs/promises",
        "fs",
        "fs/promises",
        "buffer",
        "node:child_process",
    ]) {
        const messages = await restrictedImportMessages(
            "universal",
            `import "${specifier}";\n`,
        );
        assert.equal(
            messages.length,
            1,
            `${specifier} should be rejected for universal`,
        );
    }
});

test("edge allows implemented nodejs_compat modules", async () => {
    for (const specifier of [
        "node:fs",
        "node:fs/promises",
        "node:path",
        "node:buffer",
        "node:http",
        "node:net",
        "node:dns",
        "node:tls",
        "node:crypto",
    ]) {
        const messages = await restrictedImportMessages(
            "edge",
            `import "${specifier}";\n`,
        );
        assert.equal(
            messages.length,
            0,
            `${specifier} should be allowed for edge`,
        );
    }
});

test("edge rejects non-functional Workers stub modules", async () => {
    for (const specifier of [
        "node:child_process",
        "child_process",
        "node:vm",
        "node:worker_threads",
        "node:http2",
        "node:inspector/promises",
        "node:_stream_wrap",
    ]) {
        const messages = await restrictedImportMessages(
            "edge",
            `import "${specifier}";\n`,
        );
        assert.equal(
            messages.length,
            1,
            `${specifier} should be rejected for edge`,
        );
    }
});

test("node allows Node built-ins", async () => {
    for (const specifier of ["node:fs", "node:child_process", "node:vm"]) {
        const messages = await restrictedImportMessages(
            "node",
            `import "${specifier}";\n`,
        );
        assert.equal(
            messages.length,
            0,
            `${specifier} should be allowed for node`,
        );
    }
});

test("every runtime rejects deep imports", async () => {
    for (const specifier of [
        "@sgx4u/example/src/feature.ts",
        "@sgx4u/example/dist/index.js",
    ]) {
        const messages = await restrictedImportMessages(
            "node",
            `import "${specifier}";\n`,
        );
        assert.equal(messages.length, 1, `${specifier} should be rejected`);
    }
});

test("the runtime bans cover every script and module extension under src", async () => {
    for (const extension of ["ts", "tsx", "mts", "cts", "js", "mjs", "cjs"]) {
        const messages = await restrictedImportMessages(
            "universal",
            'import "node:fs";\n',
            `src/runtime-probe.${extension}`,
        );
        assert.equal(messages.length, 1, extension);
    }
});

test("root files and scripts and turbo folders get the Node bans", async () => {
    for (const fileName of [
        "probe.ts",
        "probe.mts",
        "probe.cts",
        "probe.cjs",
        "scripts/nested/probe.mts",
        "scripts/probe.cts",
        "scripts/probe.cjs",
        "turbo/generators/probe.ts",
        "turbo/probe.cjs",
    ]) {
        const messages = await restrictedImportMessages(
            "universal",
            'import "node:fs";\nimport "@sgx4u/example/src/feature.ts";\n',
            fileName,
        );
        assert.equal(messages.length, 1, fileName);
    }
});

test("universal rejects require, dynamic import, and import equals", async () => {
    for (const sourceText of [
        'require("node:fs");\n',
        'await import("node:fs/promises");\n',
        'import fileSystem from "node:fs";\n',
        'import fileSystem = require("node:fs");\n',
    ]) {
        const messages = await restrictedImportMessages(
            "universal",
            sourceText,
        );
        assert.equal(messages.length, 1, sourceText);
    }
});

test("a template literal specifier without substitutions is checked like a string", async () => {
    /** @type {[RuntimeType, string][]} */
    const rejectedCases = [
        ["universal", "await import(`node:fs`);\n"],
        ["universal", "await import(`fs/promises`);\n"],
        ["universal", "require(`node:fs`);\n"],
        ["edge", "await import(`node:child_process`);\n"],
        ["edge", "require(`vm`);\n"],
        ["node", "await import(`@sgx4u/example/src/feature.ts`);\n"],
        ["node", "require(`@sgx4u/example/dist/index.js`);\n"],
    ];
    for (const [runtime, sourceText] of rejectedCases) {
        const messages = await restrictedImportMessages(runtime, sourceText);
        assert.equal(messages.length, 1, `${runtime}: ${sourceText}`);
    }
});

test("an allowed template literal specifier passes", async () => {
    /** @type {[RuntimeType, string][]} */
    const allowedCases = [
        ["universal", "await import(`@sgx4u/example`);\n"],
        ["edge", "await import(`node:fs`);\n"],
        ["node", "await import(`node:fs`);\n"],
        ["node", "require(`node:fs`);\n"],
    ];
    for (const [runtime, sourceText] of allowedCases) {
        const messages = await restrictedImportMessages(runtime, sourceText);
        assert.equal(messages.length, 0, `${runtime}: ${sourceText}`);
    }
});

test("a specifier built at run time is not a known module name", async () => {
    // No selector can know the value of `${}`, so this stays unchecked. The
    // README says so. The test pins that limit and shows that a template
    // whose first chunk looks like a banned name is not a false positive.
    for (const sourceText of [
        'const name = "fs";\nawait import(`node:${name}`);\n',
        'const name = "fs";\nawait import(`fs${name}`);\n',
        'const name = "fs";\nrequire(`${name}`);\n',
        'await import("node:" + "fs");\n',
    ]) {
        const messages = await restrictedImportMessages(
            "universal",
            sourceText,
        );
        assert.equal(messages.length, 0, sourceText);
    }
});

test("an unknown runtime throws instead of using the Node rules", () => {
    assert.throws(
        () =>
            definePackageConfig({
                // @ts-expect-error The test passes a runtime the type rejects.
                runtime: "web",
                rootDir: packageDirectory,
            }),
        (error) => {
            assert.ok(error instanceof TypeError);
            assert.match(
                error.message,
                /runtime must be "universal", "edge", or "node"\. Received "web"\./,
            );
            return true;
        },
    );
});

test("rootDir is required and must be absolute", () => {
    assert.throws(
        // @ts-expect-error The test omits the required rootDir.
        () => definePackageConfig({ runtime: "node" }),
        (error) => {
            assert.ok(error instanceof TypeError);
            assert.match(
                error.message,
                /rootDir must be an absolute path to the directory of the ESLint config file\. Pass import\.meta\.dirname\. Received undefined\./,
            );
            return true;
        },
    );
    assert.throws(
        () => definePackageConfig({ runtime: "node", rootDir: "packages" }),
        (error) => {
            assert.ok(error instanceof TypeError);
            assert.match(error.message, /Received "packages"\./);
            return true;
        },
    );
    assert.throws(
        // @ts-expect-error The test omits the required options.
        () => defineRootConfig(),
        (error) => {
            assert.ok(error instanceof TypeError);
            assert.match(error.message, /Received undefined\./);
            return true;
        },
    );
    assert.throws(
        () => defineRootConfig({ rootDir: "relative" }),
        (error) => {
            assert.ok(error instanceof TypeError);
            assert.match(error.message, /Received "relative"\./);
            return true;
        },
    );
});

/**
 * @param {string} directory
 * @returns {string[]}
 */
function listLintedSourceFiles(directory) {
    /** @type {string[]} */
    const relativeFiles = [];

    /**
     * @param {string} currentDirectory
     */
    function walk(currentDirectory) {
        for (const entry of readdirSync(currentDirectory, {
            withFileTypes: true,
        })) {
            if (skippedDirectories.has(entry.name)) {
                continue;
            }
            const absolutePath = path.join(currentDirectory, entry.name);
            if (entry.isDirectory()) {
                walk(absolutePath);
                continue;
            }
            if (entry.name.endsWith(".d.ts")) {
                continue;
            }
            if (!lintedSourceExtensions.has(path.extname(entry.name))) {
                continue;
            }
            relativeFiles.push(
                path
                    .relative(directory, absolutePath)
                    .split(path.sep)
                    .join("/"),
            );
        }
    }

    walk(directory);
    return relativeFiles.sort();
}

test("tsconfigRootDir applies to every file, not one glob", () => {
    const packageConfigs = configForRuntime("node");
    const unrestrictedPackageConfig = packageConfigs.find(
        (config) =>
            config.files === undefined &&
            config.languageOptions?.parserOptions?.tsconfigRootDir ===
                packageDirectory,
    );
    assert.ok(unrestrictedPackageConfig);

    const rootConfigs = defineRootConfig({ rootDir: repositoryRoot });
    const unrestrictedRootConfig = rootConfigs.find(
        (config) =>
            config.files === undefined &&
            config.languageOptions?.parserOptions?.tsconfigRootDir ===
                repositoryRoot,
    );
    assert.ok(unrestrictedRootConfig);

    const rootIgnores = rootConfigs.flatMap((config) => config.ignores ?? []);
    assert.ok(rootIgnores.includes("packages/**"));
    assert.ok(rootIgnores.includes("config/**"));
});

test("the parser block and every typed block use rootDir", () => {
    assertTsconfigRootDirectory(
        configForRuntime("node"),
        path.resolve(packageDirectory),
    );
    assertTsconfigRootDirectory(
        defineRootConfig({ rootDir: repositoryRoot }),
        path.resolve(repositoryRoot),
    );
});

test("rootDir is normalized before it is copied to tsconfigRootDir", () => {
    const unnormalizedRootDirectory = `${packageDirectory}${path.sep}`;
    assert.notEqual(unnormalizedRootDirectory, packageDirectory);
    assertTsconfigRootDirectory(
        definePackageConfig({
            runtime: "node",
            rootDir: unnormalizedRootDirectory,
        }),
        packageDirectory,
    );
});

test("the parser block parses tsdown.config.ts after several configs were loaded", async () => {
    // Loading these configs records one candidate directory each: the
    // workspace root, eslint-config, and prettier-config. The base object
    // that sets the parser carries tsconfigRootDir, so parsing
    // tsdown.config.ts does not throw when more than one candidate exists.
    for (const configFile of [
        "eslint.config.js",
        "config/eslint-config/eslint.config.js",
        "config/prettier-config/eslint.config.js",
    ]) {
        await import(pathToFileURL(path.join(repositoryRoot, configFile)).href);
    }

    /** @type {[string, RuntimeType][]} */
    const typedPackages = [
        ["config/tsdown-config", "node"],
        ["config/vitest-config", "node"],
    ];
    for (const [relativeDirectory, runtime] of typedPackages) {
        const directory = path.join(repositoryRoot, relativeDirectory);
        const configs = definePackageConfig({
            runtime,
            rootDir: directory,
        });
        const parserConfig = configs.find(
            (config) => config.languageOptions?.parser,
        );
        const filePath = path.join(directory, "tsdown.config.ts");
        const parser = parserConfig?.languageOptions?.parser;
        assert.ok(
            parser && "parseForESLint" in parser,
            `${directory} has a parser with parseForESLint`,
        );
        assert.equal(typeof parser.parseForESLint, "function");
        try {
            parser.parseForESLint(readFileSync(filePath, "utf8"), {
                ...parserConfig?.languageOptions?.parserOptions,
                filePath,
                sourceType: "module",
            });
        } catch (error) {
            assert.fail(
                `${filePath}\n${error instanceof Error ? error.message : String(error)}`,
            );
        }
    }
});

test("the root config ignores package directories and package configs do not", () => {
    const rootIgnores = defineRootConfig({
        rootDir: repositoryRoot,
    }).flatMap((config) => config.ignores ?? []);
    assert.ok(rootIgnores.includes("packages/**"));
    assert.ok(rootIgnores.includes("config/**"));

    const packageIgnores = configForRuntime("universal").flatMap(
        (config) => config.ignores ?? [],
    );
    assert.equal(packageIgnores.includes("packages/**"), false);
    assert.equal(packageIgnores.includes("config/**"), false);
});

test("globals follow the runtime", () => {
    /**
     * @param {RuntimeType} runtime
     */
    function globalsFor(runtime) {
        const configWithGlobals = configForRuntime(runtime).find(
            (config) => config.languageOptions?.globals,
        );
        assert.ok(configWithGlobals?.languageOptions?.globals);
        return configWithGlobals.languageOptions.globals;
    }

    // The globals package uses false for a read-only global. undefined means
    // the name is not declared, so no-undef would report it.
    const universalGlobals = globalsFor("universal");
    assert.equal(universalGlobals.fetch, false);
    assert.equal(universalGlobals.process, undefined);
    assert.equal(universalGlobals.window, undefined);

    const edgeGlobals = globalsFor("edge");
    assert.equal(edgeGlobals.process, false);
    assert.equal(edgeGlobals.Buffer, false);
    assert.equal(edgeGlobals.window, undefined);

    const nodeGlobals = globalsFor("node");
    assert.equal(nodeGlobals.process, false);
    assert.equal(nodeGlobals.window, undefined);
});

const skippedDirectories = new Set([
    "node_modules",
    "dist",
    ".git",
    "coverage",
    ".turbo",
]);

const lintedSourceExtensions = new Set([".js", ".mjs", ".ts"]);

/**
 * @param {string} filePath
 */
function configDirectoryFor(filePath) {
    let directory = path.dirname(filePath);
    while (!eslintConfigPath(directory)) {
        const parentDirectory = path.dirname(directory);
        assert.notEqual(
            parentDirectory,
            directory,
            `no eslint config above ${filePath}`,
        );
        directory = parentDirectory;
    }
    return directory;
}

/**
 * The `tsconfigRootDir` ESLint resolves for a file. ESLint types
 * `parserOptions` without parser-specific keys, so the value is read as a
 * string.
 *
 * @param {import("eslint").ESLint} eslint
 * @param {string} filePath
 * @returns {Promise<string | undefined>}
 */
async function tsconfigRootDirFor(eslint, filePath) {
    const calculatedConfig = await eslint.calculateConfigForFile(filePath);
    assert.ok(calculatedConfig, `no eslint config for ${filePath}`);
    const parserOptions =
        /** @type {{ tsconfigRootDir?: string } | undefined} */ (
            calculatedConfig.languageOptions?.parserOptions
        );
    return parserOptions?.tsconfigRootDir;
}

/**
 * @param {import("eslint").ESLint.LintResult[]} results
 */
function parsingErrors(results) {
    return results.flatMap((result) =>
        result.messages
            .filter(
                (message) =>
                    message.fatal === true ||
                    message.message.includes("Parsing error") ||
                    message.message.includes("tsconfigRootDir"),
            )
            .map((message) => `${result.filePath}\n${message.message}`),
    );
}

/**
 * @param {RuntimeType} runtime
 */
function configForRuntime(runtime) {
    return definePackageConfig({
        runtime,
        rootDir: packageDirectory,
    });
}

/**
 * @param {string} directory
 * @returns {string | undefined}
 */
function eslintConfigPath(directory) {
    for (const fileName of ["eslint.config.js", "eslint.config.mjs"]) {
        const configPath = path.join(directory, fileName);
        if (existsSync(configPath)) return configPath;
    }
    return undefined;
}

test("several configs in one process parse every file with that config's rootDir", async () => {
    const relativeFiles = listLintedSourceFiles(repositoryRoot);
    assert.ok(relativeFiles.length > 0);
    const rootEslint = new ESLint({ cwd: repositoryRoot });
    // A file its nearest config ignores, such as a test fixture, has no
    // config to check.
    const absoluteFiles = [];
    for (const relativeFile of relativeFiles) {
        const filePath = path.join(repositoryRoot, relativeFile);
        if (!(await rootEslint.isPathIgnored(filePath))) {
            absoluteFiles.push(filePath);
        }
    }
    assert.ok(absoluteFiles.length > 0);

    const rootResults = await rootEslint.lintFiles(absoluteFiles);
    assert.deepEqual(parsingErrors(rootResults), []);

    for (const filePath of absoluteFiles) {
        assert.equal(
            await tsconfigRootDirFor(rootEslint, filePath),
            configDirectoryFor(filePath),
            filePath,
        );
    }

    const filesByDirectory = new Map();
    for (const filePath of absoluteFiles) {
        const directory = configDirectoryFor(filePath);
        const filesInDirectory = filesByDirectory.get(directory) ?? [];
        filesInDirectory.push(filePath);
        filesByDirectory.set(directory, filesInDirectory);
    }

    for (const [directory, filesInDirectory] of filesByDirectory) {
        const directoryEslint = new ESLint({
            cwd: directory,
            overrideConfigFile: eslintConfigPath(directory),
        });
        const directoryResults =
            await directoryEslint.lintFiles(filesInDirectory);
        assert.deepEqual(parsingErrors(directoryResults), []);

        for (const filePath of filesInDirectory) {
            assert.equal(
                await tsconfigRootDirFor(directoryEslint, filePath),
                directory,
                filePath,
            );
        }
    }
});
