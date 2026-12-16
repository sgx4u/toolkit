/**
 * Finds the packages of the workspace, for the scripts that take a package
 * name on the command line.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const packageScope = "@sgx4u/";

/**
 * @typedef {object} WorkspacePackage
 * @property {string} name Name from the manifest, such as `@sgx4u/array`.
 * @property {string} directory Absolute package directory.
 * @property {string[]} scripts Names of the package's own scripts.
 * @property {string[]} devDependencies Names of its development dependencies.
 */

/**
 * Lists the packages under `packages/`, sorted by name. A repository without
 * a `packages/` folder has none.
 *
 * @param {string} repositoryDirectory Repository root.
 * @returns {WorkspacePackage[]}
 */
export function listWorkspacePackages(repositoryDirectory) {
    const packagesDirectory = path.join(repositoryDirectory, "packages");
    if (!existsSync(packagesDirectory)) return [];
    return readdirSync(packagesDirectory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => {
            const directory = path.join(packagesDirectory, entry.name);
            const manifest = JSON.parse(
                readFileSync(path.join(directory, "package.json"), "utf8"),
            );
            return {
                name: manifest.name,
                directory,
                scripts: Object.keys(manifest.scripts ?? {}),
                devDependencies: Object.keys(manifest.devDependencies ?? {}),
            };
        })
        .sort((first, second) => first.name.localeCompare(second.name));
}

/**
 * Picks the packages named on the command line.
 *
 * @param {string[]} commandArguments Package names, with or without `@sgx4u/`. A lone `--` is ignored.
 * @param {WorkspacePackage[]} packages Every package in the workspace.
 * @returns {WorkspacePackage[]} Each package once. Every package when no name is given.
 * @throws {Error} When an argument is an option or does not name a package.
 * @example
 * selectPackages(["array"], packages) // the same as ["@sgx4u/array"]
 */
export function selectPackages(commandArguments, packages) {
    const names = commandArguments.filter((argument) => argument !== "--");
    if (names.length === 0) return packages;

    const selected = names.map((name) => {
        if (name.startsWith("-")) {
            throw new Error(`Unknown option ${name}.`);
        }

        const fullName = name.startsWith(packageScope)
            ? name
            : `${packageScope}${name}`;
        const match = packages.find((entry) => entry.name === fullName);
        if (match === undefined) {
            const known = packages
                .map((entry) => entry.name.slice(packageScope.length))
                .join(", ");
            throw new Error(
                `No package is named ${name}. The packages are: ${known}.`,
            );
        }
        return match;
    });
    return [...new Set(selected)];
}
