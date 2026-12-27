/**
 * Packs the package, installs the tarball in a new project outside the
 * repository and runs the command there, as a user would.
 *
 * `pnpm check:package` runs it after the build. Workspace tests run the
 * source with every dev dependency around, so only this script notices a file
 * missing from `files`, a runtime dependency listed as a dev dependency or a
 * broken `bin`. The project is made of the test fixtures: the Shelf sources
 * and a docs folder. The toolkit packages it depends on are packed from this
 * repository, so the test also works before they are on npm. The other
 * dependencies come from the pnpm store, or from the registry when the store
 * does not have them.
 */
import { spawnSync } from "node:child_process";
import {
    cpSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const packageFolder = path.resolve(import.meta.dirname, "..");
const fixtures = path.join(packageFolder, "test", "fixtures");
const temporaryFolder = mkdtempSync(path.join(tmpdir(), "codemap-smoke-"));

try {
    smokePack(temporaryFolder);
    console.log("Pack smoke test passed.");
} catch (error) {
    console.error(`Pack smoke test failed: ${error.message}`);
    process.exitCode = 1;
} finally {
    // Windows can hold a file for a moment after a process ends.
    rmSync(temporaryFolder, { recursive: true, force: true, maxRetries: 5 });
}

/** @param {string} folder An empty folder outside the repository. */
function smokePack(folder) {
    const tarballs = new Map();
    packWithDependencies(packageFolder, folder, tarballs);

    // The space in the name is on purpose: user folders have them.
    const project = path.join(folder, "shelf project");
    createProject(project);
    writeFileSync(
        path.join(project, "pnpm-workspace.yaml"),
        `overrides: ${JSON.stringify(Object.fromEntries(tarballs))}\n`,
    );
    runPnpm(project, [
        "add",
        "--save-dev",
        "--prefer-offline",
        tarballs.get("@sgx4u/codemap"),
    ]);

    run(process.execPath, ["esm.mjs"], project);
    run(process.execPath, ["commonjs.cjs"], project);

    runPnpm(project, ["exec", "codemap", "init", "--write-scripts"]);
    runPnpm(project, ["exec", "codemap", "update"]);
    runPnpm(project, ["exec", "codemap", "build"]);
    // Every stub is still empty, so this run has to find them missing.
    const findings = runPnpm(project, ["exec", "codemap", "check"], 1);
    expectText(findings, "missing", "codemap check");

    fillNoteStubs(path.join(project, "docs", "graph", "notes"));
    runPnpm(project, ["exec", "codemap", "build"]);
    runPnpm(project, ["exec", "codemap", "check"]);
    runPnpm(project, ["exec", "codemap", "tasks"]);
    runPnpm(project, ["exec", "codemap", "docs-check"]);
    runPnpm(project, ["run", "codemap:ci"]);

    const page = readFileSync(
        path.join(project, "docs", "graph", "view", "index.html"),
        "utf8",
    );
    expectText(page, "BookmarksController", "index.html");
}

/**
 * Packs a package and every toolkit package it depends on, once each.
 *
 * @param {string} source The folder of the package.
 * @param {string} folder Gets a folder with the tarball of each package.
 * @param {Map<string, string>} tarballs Gets the tarball of each package name.
 */
function packWithDependencies(source, folder, tarballs) {
    const { name, dependencies = {} } = JSON.parse(
        readFileSync(path.join(source, "package.json"), "utf8"),
    );
    if (tarballs.has(name)) return;

    const destination = path.join(folder, path.basename(source));
    mkdirSync(destination);
    runPnpm(source, ["pack", "--pack-destination", destination]);
    const tarball = readdirSync(destination).find((file) =>
        file.endsWith(".tgz"),
    );
    if (tarball === undefined) {
        throw new Error(`pnpm pack wrote no tarball of ${name}.`);
    }
    tarballs.set(
        name,
        `file:${path.join(destination, tarball).replaceAll("\\", "/")}`,
    );

    for (const [dependency, range] of Object.entries(dependencies)) {
        if (range.startsWith("workspace:")) {
            const dependencySource = path.join(
                packageFolder,
                "..",
                dependency.slice("@sgx4u/".length),
            );
            packWithDependencies(dependencySource, folder, tarballs);
        }
    }
}

/** @param {string} project */
function createProject(project) {
    mkdirSync(project);
    const shelf = path.join(fixtures, "shelf");
    cpSync(path.join(shelf, "src"), path.join(project, "src"), {
        recursive: true,
    });
    cpSync(
        path.join(shelf, "tsconfig.json"),
        path.join(project, "tsconfig.json"),
    );
    cpSync(path.join(fixtures, "docs-ok"), path.join(project, "docs"), {
        recursive: true,
    });

    writeFileSync(
        path.join(project, "package.json"),
        '{\n    "name": "shelf",\n    "private": true\n}\n',
    );

    const check =
        'if (typeof codemap.runCli !== "function" || typeof codemap.loadConfig !== "function") throw new Error("An export is missing.");\n';
    writeFileSync(
        path.join(project, "esm.mjs"),
        `import * as codemap from "@sgx4u/codemap";\n${check}`,
    );
    writeFileSync(
        path.join(project, "commonjs.cjs"),
        `const codemap = require("@sgx4u/codemap");\n${check}`,
    );
}

/**
 * Gives every empty note the same summary, in place of the agent's work.
 *
 * @param {string} notes
 */
function fillNoteStubs(notes) {
    for (const name of readdirSync(notes, { recursive: true })) {
        if (name.endsWith(".yml")) {
            const file = path.join(notes, name);
            const text = readFileSync(file, "utf8");
            writeFileSync(
                file,
                text.replace(/summary:$/gmu, "summary: A part of Shelf."),
            );
        }
    }
}

/**
 * Runs the pnpm that started this script. Its path is needed because Windows
 * cannot start the `pnpm.cmd` on `PATH` without a shell.
 *
 * @param {string} folder
 * @param {string[]} pnpmArguments
 * @param {number} [expectedExitCode]
 * @returns {string} What it printed.
 */
function runPnpm(folder, pnpmArguments, expectedExitCode) {
    const pnpmPath = process.env.npm_execpath;
    if (pnpmPath === undefined) {
        throw new Error("run it with pnpm check:package.");
    }
    return /\.[cm]?js$/u.test(pnpmPath)
        ? run(
              process.execPath,
              [pnpmPath, ...pnpmArguments],
              folder,
              expectedExitCode,
          )
        : run(pnpmPath, pnpmArguments, folder, expectedExitCode);
}

/**
 * @param {string} file
 * @param {string[]} commandArguments
 * @param {string} folder
 * @param {number} [expectedExitCode]
 * @returns {string} What it printed.
 */
function run(file, commandArguments, folder, expectedExitCode = 0) {
    const result = spawnSync(file, commandArguments, {
        cwd: folder,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
    });
    const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
    if (result.error !== undefined || result.status !== expectedExitCode) {
        const command = [path.basename(file), ...commandArguments].join(" ");
        throw new Error(
            `"${command}" exited with ${result.status}, not ${expectedExitCode}.\n${result.error?.message ?? ""}${output}`,
        );
    }
    return output;
}

/**
 * @param {string} text
 * @param {string} expected
 * @param {string} source
 */
function expectText(text, expected, source) {
    if (!text.includes(expected)) {
        throw new Error(`${source} does not contain "${expected}".`);
    }
}
