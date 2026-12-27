/**
 * Release lines: which branch and npm dist-tag belong to a major version of
 * a library. `release.yml` runs it.
 *
 * Each library has one branch per major, `release/<package>/v<major>`, where
 * `<package>` is the library's npm name without the scope and its folder under
 * `packages/`.
 *
 * - While a major is the newest, `production` publishes it and the branch
 *   follows: after each publish, `release.yml` moves the branch of every
 *   published library to the published commit.
 * - Once a newer major is out, the branch stops following and takes fixes
 *   for its own major, published with the dist-tag `latest-v<major>`.
 *
 * Commands:
 *
 * - `dist-tag <branch>`: prints the dist-tag the branch publishes with.
 * - `branches <json>`: prints the release branch of each package in the JSON
 *   list Changesets reports after a publish.
 * - `guard <branch>`: on a release branch, prints `follows` when the branch
 *   still follows `production` and `fixes` when it takes fixes for an older
 *   major. It fails when a branch that follows holds a changeset, which would
 *   publish the newest major from the wrong branch.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const releaseBranchPattern = /^release\/([a-z0-9]+(?:-[a-z0-9]+)*)\/v(\d+)$/;

/**
 * Reads the library folder and the major version out of a release branch
 * name.
 *
 * @param {string} branch A branch name without `refs/heads/`.
 * @returns {{ folder: string, major: number } | undefined} `undefined` when `branch` is not `release/<package>/v<major>`.
 * @example
 * parseReleaseBranch("release/array/v1") // { folder: "array", major: 1 }
 * parseReleaseBranch("production") // undefined
 */
export function parseReleaseBranch(branch) {
    const match = releaseBranchPattern.exec(branch);
    if (match === null) return undefined;
    return {
        folder: match[1],
        major: Number(match[2]),
    };
}

/**
 * Names the release branch of a package version.
 *
 * @param {{ name: string, version: string }} publishedPackage The package name, with or without its scope, and its version.
 * @returns {string} `release/<package>/v<major>`.
 * @throws {Error} When the name cannot be part of a branch name or the version has no major.
 * @example
 * toReleaseBranch({ name: "@sgx4u/array", version: "1.4.2" }) // "release/array/v1"
 */
export function toReleaseBranch({ name, version }) {
    const packageName = name.slice(name.lastIndexOf("/") + 1);
    const major = /^(\d+)\./.exec(version)?.[1];
    const branch = `release/${packageName}/v${major}`;
    if (major === undefined || parseReleaseBranch(branch) === undefined) {
        throw new Error(`${name}@${version} has no release branch name.`);
    }
    return branch;
}

/**
 * Lists the release branches of the packages one publish reported.
 *
 * @param {string} publishedPackages The JSON list Changesets reports: `[{ "name": "@sgx4u/array", "version": "1.4.2" }]`.
 * @returns {string[]} One branch per library and major, without repeats.
 * @example
 * listReleaseBranches('[{"name":"@sgx4u/array","version":"1.4.2"}]') // ["release/array/v1"]
 */
export function listReleaseBranches(publishedPackages) {
    return [...new Set(JSON.parse(publishedPackages).map(toReleaseBranch))];
}

/**
 * Picks the npm dist-tag a branch publishes with.
 *
 * A dist-tag cannot be a version range, and `v1` is one, so the tag of an
 * older major is `latest-v<major>`.
 *
 * @param {string} branch A branch name without `refs/heads/`.
 * @returns {string} `latest` for `production`, `latest-v<major>` for a release branch.
 * @throws {Error} When `branch` is neither.
 * @example
 * toDistTag("production") // "latest"
 * toDistTag("release/array/v1") // "latest-v1"
 */
export function toDistTag(branch) {
    if (branch === "production") return "latest";
    const releaseLine = parseReleaseBranch(branch);
    if (releaseLine === undefined) {
        throw new Error(`${branch} does not publish a dist-tag.`);
    }
    return `latest-v${releaseLine.major}`;
}

/**
 * Tells whether a release branch still follows `production`: its major is
 * the one `production` holds.
 *
 * @param {{ branch: string, productionVersion: string | undefined }} state The release branch, and the library's version on `production` (`undefined` when it is not there).
 * @returns {boolean}
 * @example
 * followsProduction({ branch: "release/array/v1", productionVersion: "1.4.2" }) // true
 * followsProduction({ branch: "release/array/v1", productionVersion: "2.0.0" }) // false
 */
export function followsProduction({ branch, productionVersion }) {
    const releaseLine = parseReleaseBranch(branch);
    if (releaseLine === undefined || productionVersion === undefined) {
        return false;
    }
    return (
        Number(/^(\d+)\./.exec(productionVersion)?.[1]) === releaseLine.major
    );
}

/**
 * Says what is wrong with publishing from a release branch.
 *
 * A branch whose major is still the one `production` holds follows
 * `production`. A changeset there would publish the newest major from the
 * wrong branch and split the two.
 *
 * @param {{ branch: string, productionVersion: string | undefined, changesetCount: number }} state The release branch, the library's version on `production` (`undefined` when it is not there), and how many changesets the branch holds.
 * @returns {string | undefined} The problem, or `undefined` when the branch may publish.
 * @example
 * findReleaseBranchProblem({ branch: "release/array/v1", productionVersion: "1.4.2", changesetCount: 1 })
 * // "release/array/v1 follows production while 1.x is the newest major ..."
 * findReleaseBranchProblem({ branch: "release/array/v1", productionVersion: "2.0.0", changesetCount: 1 }) // undefined
 */
export function findReleaseBranchProblem({
    branch,
    productionVersion,
    changesetCount,
}) {
    const releaseLine = parseReleaseBranch(branch);
    if (releaseLine === undefined) {
        return `${branch} is not named release/<package>/v<major>.`;
    }
    if (
        changesetCount === 0 ||
        !followsProduction({ branch, productionVersion })
    ) {
        return undefined;
    }
    return `${branch} follows production while ${releaseLine.major}.x is the newest major of ${releaseLine.folder}. Land the change on develop and release it from production.`;
}

/**
 * Counts the changesets in a repository.
 *
 * @param {string} root Repository root.
 * @returns {number}
 */
function countChangesets(root) {
    const directory = path.join(root, ".changeset");
    if (!existsSync(directory)) return 0;
    return readdirSync(directory).filter(
        (file) => file.endsWith(".md") && file !== "README.md",
    ).length;
}

/**
 * Reads a library's version on `origin/production`.
 *
 * @param {string} root Repository root.
 * @param {string} folder The library's folder under `packages/`.
 * @returns {string | undefined} `undefined` when `production` has no such library.
 */
function readProductionVersion(root, folder) {
    const result = spawnSync(
        "git",
        ["show", `origin/production:packages/${folder}/package.json`],
        { cwd: root, encoding: "utf8" },
    );
    if (result.status !== 0) return undefined;
    return JSON.parse(result.stdout).version;
}

/** Runs the command named by the first argument. */
function main() {
    const root = path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        "..",
    );
    const [command, value = ""] = process.argv.slice(2);
    const branch = value;
    if (command === "dist-tag") {
        console.log(toDistTag(branch));
        return;
    }
    if (command === "branches") {
        const branches = listReleaseBranches(value || "[]");
        if (branches.length > 0) console.log(branches.join("\n"));
        return;
    }
    if (command === "guard") {
        const releaseLine = parseReleaseBranch(branch);
        const productionVersion =
            releaseLine && readProductionVersion(root, releaseLine.folder);
        const problem = findReleaseBranchProblem({
            branch,
            productionVersion,
            changesetCount: countChangesets(root),
        });
        if (problem !== undefined) {
            console.error(problem);
            process.exitCode = 1;
            return;
        }
        console.log(
            followsProduction({ branch, productionVersion })
                ? "follows"
                : "fixes",
        );
        return;
    }
    console.error(
        "Usage: release-line.mjs <dist-tag <branch> | branches <json> | guard <branch>>",
    );
    process.exitCode = 1;
}

if (
    process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    main();
}
