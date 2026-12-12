/**
 * Runs every automatic check of the verification checklist on one package.
 *
 * `pnpm verify:package <name>` checks the written rules, runs the package's
 * lint, type check, tests with coverage, build, package check and time-zone
 * tests, and prints one line per checklist item. The items are in
 * `docs/brain/modules/verification/README.md`. Every check runs even after an
 * earlier one fails, so one run shows everything that is wrong. With no name
 * it checks every package.
 *
 * The coverage thresholds and the size-limit headroom are printed but never
 * fail the run. They show what a verify task has to raise.
 */

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
    compareWithBaseline,
    describeProblems,
    findRuleViolations,
    readBaseline,
    ruleItems,
} from "./check-package-rules.mjs";
import { runPnpmSync } from "./pnpm-process.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "..");

const packageScope = "@sgx4u/";

// D-004 asks for about 2% between a built entry and its limit.
const minimumHeadroomPercent = 2;

/**
 * @typedef {object} WorkspacePackage
 * @property {string} name Name from the manifest, such as `@sgx4u/array`.
 * @property {string} directory Absolute package directory.
 * @property {string[]} scripts Names of the package's own scripts.
 */

/**
 * @typedef {object} CheckResult
 * @property {string} task Package script that ran, such as `lint`, or a group of written rules.
 * @property {string[]} items Checklist items the check proves.
 * @property {boolean} passed
 * @property {number} [knownCount] Findings that the baseline allows.
 */

/**
 * @typedef {object} SizeEntry
 * @property {string} name
 * @property {number} headroomPercent Room left under the limit. Negative when the entry is over it.
 */

/**
 * @typedef {object} PackageReport
 * @property {string} name
 * @property {CheckResult[]} results
 * @property {Record<string, number> | undefined} thresholds
 * @property {SizeEntry[]} sizes
 */

// The order the checks run in, and the checklist items each one proves.
const checks = [
    { task: "lint", items: ["V-9"] },
    { task: "typecheck", items: ["V-9"] },
    { task: "test", items: ["V-7", "V-10"] },
    { task: "build", items: ["V-9"] },
    { task: "check:package", items: ["V-9"] },
    { task: "test:zones", items: ["V-10"] },
];

// What the report calls the written rules of each checklist item.
const ruleGroups = {
    "V-1": "layout",
    "V-3": "JSDoc blocks",
    "V-4": "guides and FUNCTIONS.md rows",
    "V-5": "names and types",
    "V-9": "size budget file",
};

/**
 * Lists the packages under `packages/`, sorted by name.
 *
 * @param {string} repositoryDirectory Repository root.
 * @returns {WorkspacePackage[]}
 */
export function listWorkspacePackages(repositoryDirectory) {
    const packagesDirectory = path.join(repositoryDirectory, "packages");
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

/**
 * Reads the room left under each size limit.
 *
 * @param {string} output What `size-limit --json` prints.
 * @returns {SizeEntry[]} Empty when the output is not a list of entries. An entry without a limit is left out.
 * @example
 * readSizeEntries('[{ "name": "root", "size": 900, "sizeLimit": 1000 }]')
 * // [{ name: "root", headroomPercent: 10 }]
 */
export function readSizeEntries(output) {
    let entries;
    try {
        entries = JSON.parse(output);
    } catch {
        return [];
    }
    if (!Array.isArray(entries)) return [];

    return entries
        .filter(
            (entry) =>
                Number.isFinite(entry.size) && Number.isFinite(entry.sizeLimit),
        )
        .map((entry) => ({
            name: entry.name,
            headroomPercent:
                ((entry.sizeLimit - entry.size) / entry.sizeLimit) * 100,
        }));
}

/**
 * Writes the report of one package, one line per checklist item.
 *
 * @param {PackageReport} report
 * @param {string} nodeVersion The Node version the tests ran on.
 * @returns {string}
 */
export function formatPackageReport(
    { name, results, thresholds, sizes },
    nodeVersion,
) {
    const lines = [name];
    const items = [...new Set(results.flatMap((result) => result.items))].sort(
        (first, second) => Number(first.slice(2)) - Number(second.slice(2)),
    );
    for (const item of items) {
        const itemResults = results.filter((result) =>
            result.items.includes(item),
        );
        const failed = itemResults.filter((result) => !result.passed);
        const shown = failed.length > 0 ? failed : itemResults;
        const knownCount = itemResults.reduce(
            (sum, result) => sum + (result.knownCount ?? 0),
            0,
        );
        let note = "";
        if (item === "V-10") {
            note = ` (Node ${nodeVersion} here, 22.12.0 in CI)`;
        } else if (knownCount > 0) {
            note = ` (${knownCount} known in the baseline)`;
        }
        lines.push(
            `  ${item.padEnd(5)}${failed.length > 0 ? "FAIL" : "pass"}  ${shown.map((result) => result.task).join(", ")}${note}`,
        );
    }

    lines.push(
        `  coverage threshold: ${
            thresholds === undefined
                ? "none"
                : ["lines", "branches", "functions", "statements"]
                      .map((metric) => `${metric} ${thresholds[metric] ?? "-"}`)
                      .join(", ")
        }`,
    );

    if (sizes.length === 0) {
        lines.push("  size headroom: no size budget was read");
        return lines.join("\n");
    }
    lines.push("  size headroom:");
    const nameWidth = Math.max(...sizes.map((size) => size.name.length));
    for (const { name: entryName, headroomPercent } of sizes) {
        const shownPercent = headroomPercent.toFixed(1);
        const warning =
            Number(shownPercent) < minimumHeadroomPercent
                ? `  below ${minimumHeadroomPercent}%`
                : "";
        lines.push(
            `    ${entryName.padEnd(nameWidth)}  ${shownPercent.padStart(5)}%${warning}`,
        );
    }
    return lines.join("\n");
}

/**
 * Runs one package script through turbo, which builds what it needs first.
 *
 * `--force` skips the cache, so the result comes from this Node version.
 *
 * @param {WorkspacePackage} workspacePackage
 * @param {string} task
 * @returns {boolean} Whether the script passed. Its output is printed only when it fails.
 */
function runCheck(workspacePackage, task) {
    const result = runPnpmSync(
        [
            "exec",
            "turbo",
            "run",
            task,
            `--filter=${workspacePackage.name}`,
            "--force",
            "--output-logs=errors-only",
        ],
        {
            cwd: repositoryRoot,
            encoding: "utf8",
            maxBuffer: Number.POSITIVE_INFINITY,
        },
    );
    if (result.status === 0) return true;

    console.error(
        [result.stdout, result.stderr, result.error?.message]
            .filter(Boolean)
            .join("\n"),
    );
    return false;
}

/**
 * Checks the written rules, one result per checklist item.
 *
 * @param {WorkspacePackage} workspacePackage
 * @returns {CheckResult[]} New findings and fixed baseline entries are printed.
 */
function checkRules({ directory }) {
    const folderName = path.basename(directory);
    const comparison = compareWithBaseline(
        findRuleViolations(directory),
        readBaseline()[folderName],
    );
    for (const problem of describeProblems(folderName, comparison)) {
        console.error(problem);
    }

    const { added, known, stale } = comparison;
    return Object.entries(ruleGroups).map(([item, task]) => {
        /** @param {{ rule: string }} finding */
        const isInGroup = ({ rule }) => ruleItems[rule] === item;
        return {
            task,
            items: [item],
            passed: ![...added, ...stale].some(isInGroup),
            knownCount: known.filter(isInGroup).length,
        };
    });
}

/**
 * Reads the coverage thresholds from the package's own Vitest config.
 *
 * @param {WorkspacePackage} workspacePackage A package whose dependencies are built.
 * @returns {Promise<Record<string, number> | undefined>} `undefined` when the config sets none or does not load.
 */
async function readThresholds({ directory }) {
    try {
        const configUrl = pathToFileURL(
            path.join(directory, "vitest.config.ts"),
        );
        const config = (await import(configUrl.href)).default;
        return config.test?.coverage?.thresholds;
    } catch (error) {
        console.error(`The Vitest config did not load: ${String(error)}`);
        return undefined;
    }
}

/**
 * Checks the written rules and runs every check a package has a script for.
 *
 * @param {WorkspacePackage} workspacePackage
 * @returns {Promise<PackageReport>}
 */
async function verifyPackage(workspacePackage) {
    const { name, directory, scripts } = workspacePackage;
    const results = checkRules(workspacePackage);
    for (const { task, items } of checks) {
        if (!scripts.includes(task)) continue;

        const passed = runCheck(workspacePackage, task);
        console.log(`${name} ${task}: ${passed ? "pass" : "FAIL"}`);
        results.push({ task, items, passed });
    }

    const sizes = scripts.includes("check:package")
        ? readSizeEntries(
              String(
                  runPnpmSync(
                      [
                          "exec",
                          "size-limit",
                          "--config",
                          "./size-limit.config.js",
                          "--json",
                      ],
                      { cwd: directory, encoding: "utf8" },
                  ).stdout,
              ),
          )
        : [];

    return {
        name,
        results,
        thresholds: await readThresholds(workspacePackage),
        sizes,
    };
}

async function main() {
    const packages = selectPackages(
        process.argv.slice(2),
        listWorkspacePackages(repositoryRoot),
    );

    /** @type {PackageReport[]} */
    const reports = [];
    for (const workspacePackage of packages) {
        reports.push(await verifyPackage(workspacePackage));
    }

    for (const report of reports) {
        console.log(`\n${formatPackageReport(report, process.version)}`);
    }

    const failedNames = reports
        .filter((report) => report.results.some((result) => !result.passed))
        .map((report) => report.name);
    if (failedNames.length > 0) {
        console.error(`\nFailed: ${failedNames.join(", ")}`);
        process.exitCode = 1;
    }
}

if (
    process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    try {
        await main();
    } catch (error) {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    }
}
