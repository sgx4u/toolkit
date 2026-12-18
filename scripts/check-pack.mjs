/**
 * Fails when a publishable library under `packages/` would pack a file that
 * must not be published, leave out `LICENSE`, or grow past the size cap.
 *
 * `pnpm check` and the release workflow run `node scripts/check-pack.mjs`
 * after the packages are built. The preview is `pnpm pack --dry-run`, so
 * nothing is uploaded. With no `packages/` folder there is nothing to check.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runPnpmSync } from "./pnpm-process.mjs";

// Tests, per-function guides under `src` (the package README is the published
// prose) and source maps (the shared tsdown preset writes none).
const deniedFileExpressions = [
    /(^|\/)\.env(\.|$)/,
    /\.test\.[cm]?[jt]sx?$/,
    /(^|\/)src\/.*\.md$/,
    /\.map$/,
];

// pnpm packs the workspace root `LICENSE` into a package that has none.
const requiredFile = "LICENSE";

// `pnpm pack --dry-run` reports no size, so this caps the files' bytes on disk.
const maximumPackBytes = 1_000_000;

function main() {
    const repositoryRoot = path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        "..",
    );
    const packageDirectories = listPublishablePackages(repositoryRoot);
    if (packageDirectories.length === 0) {
        console.log(
            "No publishable packages under packages/, nothing to pack.",
        );
        return;
    }

    let failed = false;
    for (const packageDirectory of packageDirectories) {
        const label = path
            .relative(repositoryRoot, packageDirectory)
            .split(path.sep)
            .join("/");
        const files = readPackedFiles(packageDirectory);
        // pnpm adds the workspace root LICENSE, which is not in the package folder.
        const sizeBytes = files
            .map((file) => path.join(packageDirectory, file))
            .filter((file) => existsSync(file))
            .reduce((total, file) => total + statSync(file).size, 0);
        for (const problem of findPackProblems(files, sizeBytes)) {
            console.error(`${label} pack ${problem}`);
            failed = true;
        }
    }
    process.exitCode = failed ? 1 : 0;
}

/**
 * Directories of the non-private packages directly under `packages/`.
 *
 * @param {string} repositoryRoot
 * @returns {string[]} Absolute paths, sorted. Empty when `packages/` is missing.
 * @example
 * listPublishablePackages("/repo") // ["/repo/packages/array"]
 */
export function listPublishablePackages(repositoryRoot) {
    const packagesDirectory = path.join(repositoryRoot, "packages");
    if (!existsSync(packagesDirectory)) {
        return [];
    }
    return readdirSync(packagesDirectory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(packagesDirectory, entry.name))
        .filter((directory) => {
            const manifestPath = path.join(directory, "package.json");
            return (
                existsSync(manifestPath) &&
                JSON.parse(readFileSync(manifestPath, "utf8")).private !== true
            );
        })
        .sort();
}

/**
 * What is wrong with one pack preview.
 *
 * @param {string[]} files Paths as `pnpm pack` reports them, using `/`.
 * @param {number} sizeBytes Total size of those files.
 * @returns {string[]} One message per problem; empty when the pack is fine.
 * @example
 * findPackProblems(["dist/index.js"], 10) // ["has no LICENSE; ..."]
 */
export function findPackProblems(files, sizeBytes) {
    const problems = files
        .filter((file) =>
            deniedFileExpressions.some((expression) => expression.test(file)),
        )
        .map((file) => `includes ${file}, which is not publishable.`);
    if (!files.includes(requiredFile)) {
        problems.push(
            `has no ${requiredFile}; pack it with pnpm from the workspace, which adds the root ${requiredFile}.`,
        );
    }
    if (sizeBytes > maximumPackBytes) {
        problems.push(
            `is ${sizeBytes} bytes, above the ${maximumPackBytes} byte cap.`,
        );
    }
    return problems;
}

/**
 * @param {string} packageDirectory Built package directory.
 * @returns {string[]} File paths `pnpm pack` would put in the tarball.
 */
function readPackedFiles(packageDirectory) {
    const result = runPnpmSync(["pack", "--dry-run", "--json"], {
        cwd: packageDirectory,
        encoding: "utf8",
    });
    if (result.status !== 0) {
        throw new Error(
            `pnpm pack failed in ${packageDirectory}: ${result.error?.message ?? result.stderr}`,
        );
    }
    return JSON.parse(String(result.stdout)).files.map(
        (/** @type {{ path: string }} */ file) => file.path,
    );
}

if (path.resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
    main();
}
