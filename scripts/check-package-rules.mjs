/**
 * Checks the package layout rules that no other tool checks. `pnpm lint:repo`
 * runs `node scripts/check-package-rules.mjs`.
 *
 * - layout: a function folder holds `<name>.ts` and `<name>.test.ts`, and
 *   `<name>.type.ts` when `<name>.ts` exports a type.
 * - barrel: `index.ts` files and package entries only re-export, as a flat
 *   list of `export { a } from "./area/name/name.js"` lines. `export *` and a
 *   default export are not followed, so they are reported.
 * - guide: each function the entry exports has `<name>.md` next to its source.
 * - functions-row: each function the entry exports has a row (or a heading)
 *   in the package's `FUNCTIONS.md`.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const exportLinePattern =
    /export\s+(type\s+)?\{([^}]*)\}\s*from\s*"([^"]+)"\s*;?/g;

/**
 * @typedef {object} Finding
 * @property {"layout" | "barrel" | "guide" | "functions-row"} rule
 * @property {string} file Path from the repository root, with `/`.
 * @property {string} message
 */

/**
 * Checks every package under `<root>/packages`.
 *
 * @param {string} root Repository root.
 * @returns {Finding[]} Empty when `packages/` is missing or empty. A folder without a `package.json` is not a package and is skipped.
 */
export function findRuleViolations(root) {
    const packagesDirectory = path.join(root, "packages");
    if (!existsSync(packagesDirectory)) return [];
    return readdirSync(packagesDirectory, { withFileTypes: true })
        .map((entry) => path.join(packagesDirectory, entry.name))
        .filter((directory) => existsSync(path.join(directory, "package.json")))
        .flatMap((directory) => checkPackage(root, directory));
}

/**
 * @param {string} root
 * @param {string} packageDirectory
 * @returns {Finding[]}
 */
function checkPackage(root, packageDirectory) {
    const manifest = JSON.parse(
        readFileSync(path.join(packageDirectory, "package.json"), "utf8"),
    );
    const files = listSourceFiles(path.join(packageDirectory, "src"));
    const entries = listEntryFiles(packageDirectory, manifest);
    const barrels = new Set([
        ...files.filter((file) => path.basename(file) === "index.ts"),
        ...entries,
    ]);

    return [
        ...checkLayout(files),
        ...[...barrels].flatMap(checkBarrel),
        // A private package is not published, so it needs no guides.
        ...(manifest.private
            ? []
            : checkEntryExports(packageDirectory, entries)),
    ].map((finding) => ({
        ...finding,
        file: path.relative(root, finding.file).split(path.sep).join("/"),
    }));
}

/**
 * @param {string} directory
 * @returns {string[]} Absolute paths of the `.ts` files below it, sorted.
 */
function listSourceFiles(directory) {
    return readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
        .map((entry) => path.join(entry.parentPath, entry.name))
        .sort();
}

/**
 * @param {string} packageDirectory
 * @param {{ private?: boolean, exports?: Record<string, string | Record<string, any>> }} manifest
 * @returns {string[]} Absolute source file of each public entry.
 */
function listEntryFiles(packageDirectory, manifest) {
    return Object.entries(manifest.exports ?? {})
        .filter(([subpath]) => subpath !== "./package.json")
        .map(([, target]) =>
            path.join(
                packageDirectory,
                typeof target === "string" ? target : target["@sgx4u/source"],
            ),
        );
}

/**
 * A folder with no file of its own name, such as `utils`, groups other files
 * and is not a function folder.
 *
 * @param {string[]} files
 * @returns {Finding[]}
 */
function checkLayout(files) {
    const known = new Set(files);
    const folders = [...new Set(files.map((file) => path.dirname(file)))];
    return folders.flatMap((folder) => {
        const base = path.join(folder, path.basename(folder));
        if (!known.has(`${base}.ts`) && !known.has(`${base}.test.ts`)) {
            return [];
        }
        const required = [`${base}.ts`, `${base}.test.ts`];
        if (
            known.has(`${base}.ts`) &&
            /^export\s+(declare\s+)?(type|interface|namespace)\s/m.test(
                readFileSync(`${base}.ts`, "utf8"),
            )
        ) {
            required.push(`${base}.type.ts`);
        }
        return required
            .filter((file) => !known.has(file))
            .map((file) => ({
                rule: /** @type {const} */ ("layout"),
                file,
                message: "the function folder has no such file",
            }));
    });
}

/**
 * @param {string} file
 * @returns {Finding[]}
 */
function checkBarrel(file) {
    const rest = stripComments(readFileSync(file, "utf8"))
        .replace(exportLinePattern, "")
        .trim();
    if (rest === "") return [];
    return [
        {
            rule: "barrel",
            file,
            message: `the file holds more than flat re-exports, starting with "${rest.split("\n")[0]}"`,
        },
    ];
}

/**
 * Checks the guide and the `FUNCTIONS.md` row of each function an entry
 * exports. A type has neither.
 *
 * @param {string} packageDirectory
 * @param {string[]} entries
 * @returns {Finding[]}
 */
function checkEntryExports(packageDirectory, entries) {
    const functionsPath = path.join(packageDirectory, "FUNCTIONS.md");
    const rowNames = existsSync(functionsPath)
        ? new Set(
              [
                  ...readFileSync(functionsPath, "utf8").matchAll(
                      /^(?:\||#+)\s*\[?`(\w+)`/gm,
                  ),
              ].map((match) => match[1]),
          )
        : new Set();

    return entries.flatMap((entry) =>
        listFunctionExports(entry).flatMap(({ name, source }) => {
            /** @type {Finding[]} */
            const findings = [];
            if (!existsSync(source.replace(/\.ts$/, ".md"))) {
                findings.push({
                    rule: "guide",
                    file: source,
                    message: `${name} has no guide next to its file`,
                });
            }
            if (!rowNames.has(name)) {
                findings.push({
                    rule: "functions-row",
                    file: functionsPath,
                    message: `${name} has no row in FUNCTIONS.md`,
                });
            }
            return findings;
        }),
    );
}

/**
 * @param {string} entry
 * @returns {{ name: string, source: string }[]} The value exports of a flat entry, with the source file of each.
 */
function listFunctionExports(entry) {
    const text = stripComments(readFileSync(entry, "utf8"));
    return [...text.matchAll(exportLinePattern)]
        .filter(([, isTypeExport]) => isTypeExport === undefined)
        .flatMap(([, , names, specifier]) => {
            const source = path.resolve(
                path.dirname(entry),
                specifier.replace(/\.js$/, ".ts"),
            );
            return names
                .split(",")
                .map((item) => item.trim())
                .filter((item) => item !== "" && !item.startsWith("type "))
                .map((item) => ({
                    name: item.split(/\s+as\s+/).pop() ?? item,
                    source,
                }));
        });
}

/**
 * @param {string} text
 */
function stripComments(text) {
    return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function main() {
    const root = path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        "..",
    );
    const findings = findRuleViolations(root);
    if (findings.length > 0) {
        console.error(
            findings
                .map(
                    ({ rule, file, message }) =>
                        `${file} [${rule}] ${message}.`,
                )
                .join("\n"),
        );
        process.exitCode = 1;
        return;
    }
    console.log("The package rules hold.");
}

if (
    process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    main();
}
