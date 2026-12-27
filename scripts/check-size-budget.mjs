/**
 * Checks that every size limit of a package is fitted: the smallest step that
 * keeps at least 2% headroom.
 *
 * Each limit is fitted to its entry: the limit
 * is the smallest step of 10 bytes (0.01 kB) that leaves at least 2% between
 * the built size and the limit. A limit below that fails, because the entry
 * is over the rule or over its budget. A limit above it fails too, because a
 * loose budget hides growth.
 *
 * `node ../../scripts/check-size-budget.mjs`, run by each package's
 * `check:package`, measures the built entries with `size-limit --json` in the
 * current directory, prints one line per entry and exits with 1 when a limit
 * is not its fitted limit.
 *
 * `pnpm size:fit [name …]` builds the packages, then runs this script with
 * `--write` from the repository root: it measures every package with a size
 * budget, or the ones named, and rewrites each limit in
 * `size-limit.config.js` to its fitted limit.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runPnpmSync } from "./pnpm-process.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "..");
const sizeConfigName = "size-limit.config.js";

// At least 2% under the limit, in steps of 10 bytes.
const headroomPercent = 2;
const stepBytes = 10;

/**
 * @typedef {object} SizeBudget
 * @property {string} name Entry name in `size-limit.config.js`.
 * @property {number} size Built size in bytes.
 * @property {number} limit Current limit in bytes.
 * @property {number} fittedLimit The limit the rule asks for, in bytes.
 */

/**
 * Returns the smallest limit, in steps of 10 bytes, that keeps 2% headroom.
 *
 * Integer arithmetic, so the result does not depend on rounding:
 * `(limit - size) / limit >= 2 / 100` is `98 * limit >= 100 * size`.
 *
 * @param {number} size Built size in bytes.
 * @returns {number} Limit in bytes.
 * @example
 * fitLimit(1347) // 1380, which leaves 2.39%
 */
export function fitLimit(size) {
    const numerator = 100 * size;
    const denominator = (100 - headroomPercent) * stepBytes;
    return Math.ceil(numerator / denominator) * stepBytes;
}

/**
 * Reads the entries that have a limit from `size-limit --json` output.
 *
 * @param {string} output What `size-limit --json` prints.
 * @returns {SizeBudget[]} Empty when the output is not a list of entries.
 * @example
 * readSizeBudgets('[{ "name": "root", "size": 980, "sizeLimit": 1000 }]')
 * // [{ name: "root", size: 980, limit: 1000, fittedLimit: 1000 }]
 */
export function readSizeBudgets(output) {
    /** @type {unknown} */
    let parsed;
    try {
        parsed = JSON.parse(output);
    } catch {
        return [];
    }
    if (!Array.isArray(parsed)) return [];

    return parsed
        .filter(
            (entry) =>
                typeof entry?.name === "string" &&
                Number.isFinite(entry.size) &&
                Number.isFinite(entry.sizeLimit),
        )
        .map((entry) => ({
            name: entry.name,
            size: entry.size,
            // size-limit floors the parsed limit, so 2.01 kB can arrive as 2009.
            limit: Math.round(entry.sizeLimit / stepBytes) * stepBytes,
            fittedLimit: fitLimit(entry.size),
        }));
}

/**
 * Writes a limit the way the size budgets do, in kB of 1,000 bytes.
 *
 * @param {number} bytes A multiple of 10.
 * @returns {string}
 * @example
 * formatLimit(1380) // "1.38 kB"
 * formatLimit(25000) // "25 kB"
 */
export function formatLimit(bytes) {
    const kilobytes = (bytes / 1000).toFixed(2).replace(/\.?0+$/, "");
    return `${kilobytes} kB`;
}

/**
 * Describes each limit that is not its fitted limit.
 *
 * @param {SizeBudget[]} budgets
 * @returns {string[]} One line per problem. Empty when every limit fits.
 */
export function describeBudgetProblems(budgets) {
    return budgets
        .filter(({ limit, fittedLimit }) => limit !== fittedLimit)
        .map(({ name, size, limit, fittedLimit }) => {
            const reason =
                limit < fittedLimit
                    ? "leaves less than 2% headroom"
                    : "leaves more than 2% headroom";
            return `${name}: ${size} B under a limit of ${formatLimit(limit)} ${reason}; the limit should be ${formatLimit(fittedLimit)}.`;
        });
}

/**
 * Sets each named entry's limit in the text of `size-limit.config.js`.
 *
 * @param {string} configText
 * @param {SizeBudget[]} budgets
 * @returns {string} The text with every limit set to its fitted limit.
 * @throws {Error} When an entry name is missing from the text, or appears more than once.
 */
export function rewriteLimits(configText, budgets) {
    let text = configText;
    for (const { name, fittedLimit } of budgets) {
        const nameLine = `name: ${JSON.stringify(name)},`;
        const first = text.indexOf(nameLine);
        if (first === -1 || text.indexOf(nameLine, first + 1) !== -1) {
            throw new Error(
                `${sizeConfigName} must name the entry ${JSON.stringify(name)} exactly once.`,
            );
        }

        const next = text.indexOf("name: ", first + nameLine.length);
        const end = next === -1 ? text.length : next;
        const entry = text.slice(first, end);
        if (!/limit: "[^"]*"/.test(entry)) {
            throw new Error(
                `The entry ${JSON.stringify(name)} in ${sizeConfigName} has no limit.`,
            );
        }
        const updated = entry.replace(
            /limit: "[^"]*"/,
            `limit: "${formatLimit(fittedLimit)}"`,
        );
        text = text.slice(0, first) + updated + text.slice(end);
    }
    return text;
}

/**
 * Measures the built entries of the package in `directory`.
 *
 * @param {string} directory Package directory with a built `dist/`.
 * @returns {SizeBudget[]}
 * @throws {Error} When size-limit prints no entries, such as when `dist/` is missing.
 */
function measure(directory) {
    const result = runPnpmSync(
        ["exec", "size-limit", "--config", `./${sizeConfigName}`, "--json"],
        { cwd: directory, encoding: "utf8", maxBuffer: Infinity },
    );
    const budgets = readSizeBudgets(String(result.stdout));
    if (budgets.length === 0) {
        throw new Error(
            [
                `size-limit measured nothing in ${directory}.`,
                "Build the package first, and run this script through pnpm: `pnpm run check:package` in the package, or `pnpm size:fit` from the root.",
                String(result.stdout),
                String(result.stderr),
            ].join("\n"),
        );
    }
    return budgets;
}

/**
 * Prints each entry and fails when a limit is not its fitted limit.
 *
 * @param {string} directory
 * @returns {boolean} Whether every limit fits.
 */
function checkPackage(directory) {
    const budgets = measure(directory);
    const nameWidth = Math.max(...budgets.map(({ name }) => name.length));
    for (const { name, size, limit } of budgets) {
        const headroom = (((limit - size) / limit) * 100).toFixed(2);
        console.log(
            `  ${name.padEnd(nameWidth)}  ${String(size).padStart(7)} B  limit ${formatLimit(limit).padStart(9)}  headroom ${headroom}%`,
        );
    }

    const problems = describeBudgetProblems(budgets);
    if (problems.length === 0) return true;

    console.error(
        [
            "Each size limit must be its fitted limit: the smallest 0.01 kB step that leaves at least 2% headroom.",
            ...problems.map((problem) => `  ${problem}`),
            "Run `pnpm size:fit` from the repository root to rewrite the limits.",
        ].join("\n"),
    );
    return false;
}

/**
 * Rewrites the limits of each selected package.
 *
 * @param {string[]} names Folder names under `packages/`, or package names such as `@sgx4u/array`. Every package with a size budget when empty.
 * @throws {Error} When a name has no size budget under `packages/`.
 */
function writePackages(names) {
    const packagesDirectory = path.join(repositoryRoot, "packages");
    const budgeted = existsSync(packagesDirectory)
        ? readdirSync(packagesDirectory).filter((name) =>
              existsSync(path.join(packagesDirectory, name, sizeConfigName)),
          )
        : [];
    const selected = names.map((name) => name.replace(/^@sgx4u\//, ""));
    const unknown = selected.filter((name) => !budgeted.includes(name));
    if (unknown.length > 0) {
        throw new Error(
            `No package with a size budget is named ${unknown.join(", ")}. The packages are: ${budgeted.join(", ")}.`,
        );
    }

    for (const name of selected.length === 0 ? budgeted : selected) {
        const directory = path.join(packagesDirectory, name);
        const configPath = path.join(directory, sizeConfigName);
        const budgets = measure(directory);
        const before = readFileSync(configPath, "utf8");
        const after = rewriteLimits(before, budgets);
        if (after !== before) writeFileSync(configPath, after);
        const changed = describeBudgetProblems(budgets).length;
        console.log(`${name}: ${changed} of ${budgets.length} limits fitted.`);
    }
}

/** Runs `--write` over the named packages, or checks the package in the current directory. */
function main() {
    const commandArguments = process.argv.slice(2);
    if (commandArguments.includes("--write")) {
        writePackages(
            commandArguments.filter(
                (argument) => argument !== "--write" && argument !== "--",
            ),
        );
        return;
    }

    if (!checkPackage(process.cwd())) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
    main();
}
