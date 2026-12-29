/**
 * Checks the package layout rules that no other tool checks. `pnpm lint:repo`
 * runs `node scripts/check-package-rules.mjs`.
 *
 * - layout: a function folder holds `<name>.ts` and `<name>.test.ts`, and
 *   `<name>.type.ts` when `<name>.ts` exports a type.
 * - barrel: `index.ts` files and package entries only re-export, as a flat
 *   list of `export { a } from "./name/name.js"` lines. `export *` and a
 *   default export are not followed, so they are reported.
 * - jsdoc: each function the entry exports has a JSDoc block above its first
 *   declaration, with a summary and an `@example`, and each
 *   `@see {@link name}` in it names an export of the same entry. The JSDoc is
 *   the function's only documentation, so there is no `<name>.md` beside it.
 * - functions-row: each function the entry exports has a row (or a heading)
 *   in the package's `FUNCTIONS.md`, which `scripts/function-index.mjs`
 *   writes.
 * - toolkit: `@sgx4u/toolkit` has no code. Its dependencies are exactly the
 *   published libraries, as `workspace:^`, and its README lists each one.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listPublishablePackages } from "./check-pack.mjs";

// The package that installs every library and has no code.
const toolkitName = "@sgx4u/toolkit";

const exportLinePattern =
    /export\s+(type\s+)?\{([^}]*)\}\s*from\s*"([^"]+)"\s*;?/g;

/**
 * @typedef {object} Finding
 * @property {"layout" | "barrel" | "jsdoc" | "functions-row" | "toolkit"} rule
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
 * Checks the layout, barrels and entry exports of one package.
 *
 * @param {string} root Repository root, so findings use paths relative to it.
 * @param {string} packageDirectory
 * @returns {Finding[]}
 */
function checkPackage(root, packageDirectory) {
    const manifest = JSON.parse(
        readFileSync(path.join(packageDirectory, "package.json"), "utf8"),
    );
    if (manifest.name === toolkitName) {
        return checkToolkit(root, packageDirectory, manifest);
    }
    const sourceDirectory = path.join(packageDirectory, "src");
    if (!existsSync(sourceDirectory)) {
        return [
            {
                rule: "layout",
                file: path
                    .relative(root, sourceDirectory)
                    .split(path.sep)
                    .join("/"),
                message: "the package has no src folder",
            },
        ];
    }
    const files = listSourceFiles(sourceDirectory);
    const entries = listEntryFiles(packageDirectory, manifest);
    const barrels = new Set([
        ...files.filter((file) => path.basename(file) === "index.ts"),
        ...entries,
    ]);

    return [
        ...Object.entries(manifest.exports ?? {})
            .filter(
                ([subpath, target]) =>
                    subpath !== "./package.json" &&
                    typeof target !== "string" &&
                    typeof target["@sgx4u/source"] !== "string",
            )
            .map(([subpath]) => ({
                rule: /** @type {const} */ ("layout"),
                file: path.join(packageDirectory, "package.json"),
                message: `exports["${subpath}"] has no "@sgx4u/source" condition, so its source cannot be checked`,
            })),
        ...checkLayout(files),
        ...[...barrels].flatMap(checkBarrel),
        // A private package is not published, so its functions need no docs.
        ...(manifest.private
            ? []
            : checkEntryExports(packageDirectory, entries)),
    ].map((finding) => ({
        ...finding,
        file: path.relative(root, finding.file).split(path.sep).join("/"),
    }));
}

/**
 * Checks that `@sgx4u/toolkit` installs and lists every published library.
 *
 * @param {string} root Repository root.
 * @param {string} packageDirectory
 * @param {{ dependencies?: Record<string, string> }} manifest
 * @returns {Finding[]}
 */
function checkToolkit(root, packageDirectory, manifest) {
    const dependencies = manifest.dependencies ?? {};
    /** @type {string[]} */
    const libraries = listPublishablePackages(root)
        .filter((directory) => directory !== packageDirectory)
        .map(
            (directory) =>
                JSON.parse(
                    readFileSync(path.join(directory, "package.json"), "utf8"),
                ).name,
        );
    const folder = path
        .relative(root, packageDirectory)
        .split(path.sep)
        .join("/");
    const readmePath = path.join(packageDirectory, "README.md");
    const readme = existsSync(readmePath)
        ? readFileSync(readmePath, "utf8")
        : "";

    return [
        ...libraries
            .filter((name) => dependencies[name] !== "workspace:^")
            .map((name) => ({
                file: `${folder}/package.json`,
                message: `dependencies needs "${name}": "workspace:^"`,
            })),
        ...Object.keys(dependencies)
            .filter((name) => !libraries.includes(name))
            .map((name) => ({
                file: `${folder}/package.json`,
                message: `${name} is not a published library`,
            })),
        ...libraries
            .filter((name) => !readme.includes(`- [\`${name}\`](`))
            .map((name) => ({
                file: `${folder}/README.md`,
                message: `${name} is not in the list of libraries`,
            })),
    ].map((finding) => ({
        rule: /** @type {const} */ ("toolkit"),
        ...finding,
    }));
}

/**
 * Lists the `.ts` files below a directory.
 *
 * @param {string} directory
 * @returns {string[]} Absolute paths, sorted.
 */
function listSourceFiles(directory) {
    return readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
        .map((entry) => path.join(entry.parentPath, entry.name))
        .sort();
}

/**
 * Finds the source file behind each public export of a package.
 *
 * @param {string} packageDirectory
 * @param {{ private?: boolean, exports?: Record<string, string | Record<string, any>> }} manifest
 * @returns {string[]} Absolute source file of each public entry. An entry without a `@sgx4u/source` condition has none and is left out.
 */
export function listEntryFiles(packageDirectory, manifest) {
    return Object.entries(manifest.exports ?? {})
        .filter(([subpath]) => subpath !== "./package.json")
        .map(([, target]) =>
            typeof target === "string" ? target : target["@sgx4u/source"],
        )
        .filter((source) => typeof source === "string")
        .map((source) => path.join(packageDirectory, source));
}

/**
 * Finds the missing files of each function folder. A folder with no file of
 * its own name, such as `utils`, groups other files and is not a function
 * folder.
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
 * Reports anything in a barrel file besides flat re-exports.
 *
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
 * Checks the JSDoc and the `FUNCTIONS.md` row of each function an entry
 * exports. A type needs neither.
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

    return entries.flatMap((entry) => {
        const exportNames = listExportNames(entry);
        return listFunctionExports(entry).flatMap(({ name, source }) => {
            /** @type {Finding[]} */
            const findings = checkFunctionDoc(name, source, exportNames).map(
                (message) => ({
                    rule: /** @type {const} */ ("jsdoc"),
                    file: source,
                    message,
                }),
            );
            if (!rowNames.has(name)) {
                findings.push({
                    rule: "functions-row",
                    file: functionsPath,
                    message: `${name} has no row in FUNCTIONS.md`,
                });
            }
            return findings;
        });
    });
}

/**
 * Checks the JSDoc block of one exported function.
 *
 * @param {string} name
 * @param {string} source
 * @param {Set<string>} exportNames Every name the entry exports.
 * @returns {string[]} What is wrong with the JSDoc, if anything.
 */
function checkFunctionDoc(name, source, exportNames) {
    if (existsSync(source.replace(/\.ts$/, ".md"))) {
        return [`${name} has a guide file; its JSDoc is its documentation`];
    }
    const doc = readFunctionDoc(source, name);
    if (doc === undefined) return [`${name} has no JSDoc above it`];

    const problems = [];
    if (doc.summary === "") problems.push(`${name} has no JSDoc summary`);
    if (!/^@example\b/m.test(doc.text)) {
        problems.push(`${name} has no @example`);
    }
    for (const [, target] of doc.text.matchAll(/^@see\s+\{@link\s+(\w+)/gm)) {
        if (!exportNames.has(target)) {
            problems.push(
                `${name} has a @see to ${target}, which the entry does not export`,
            );
        }
    }
    return problems;
}

/**
 * Reads the JSDoc block above the first declaration of an exported function,
 * class or constant.
 *
 * @param {string} source Absolute path of the function's file.
 * @param {string} name
 * @returns {{ summary: string, text: string } | undefined} `text` is the block without its comment marks; `summary` is its first paragraph on one line. `undefined` when the function has no block.
 */
export function readFunctionDoc(source, name) {
    if (!existsSync(source)) return undefined;
    const match = new RegExp(
        String.raw`/\*\*((?:(?!\*/)[\s\S])*)\*/\s*export\s+(?:(?:async\s+)?function(?:\s*\*)?|class|const)\s+${name}\b`,
    ).exec(readFileSync(source, "utf8"));
    if (match === null) return undefined;

    const text = match[1]
        .split("\n")
        .map((line) => line.replace(/^\s*\*\s?/, "").trimEnd())
        .join("\n")
        .trim();
    const summary = text
        .split(/\n\s*\n|\n(?=@)/)[0]
        .replace(/\s+/g, " ")
        .trim();
    return { summary: summary.startsWith("@") ? "" : summary, text };
}

/**
 * Lists what a flat entry exports.
 *
 * @param {string} entry
 * @returns {Set<string>} Every name, values and types.
 */
function listExportNames(entry) {
    const text = stripComments(readFileSync(entry, "utf8"));
    return new Set(
        [...text.matchAll(exportLinePattern)].flatMap(([, , names]) =>
            names
                .split(",")
                .map((item) => item.trim().replace(/^type\s+/, ""))
                .filter((item) => item !== "")
                .map((item) => item.split(/\s+as\s+/).pop() ?? item),
        ),
    );
}

/**
 * Lists the value exports of a flat entry.
 *
 * @param {string} entry
 * @returns {{ name: string, source: string }[]} The value exports of a flat entry, with the source file of each.
 */
export function listFunctionExports(entry) {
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
 * Removes block comments and whole-line `//` comments.
 *
 * @param {string} text
 * @returns {string}
 */
function stripComments(text) {
    return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

/** Prints every rule violation and sets exit code 1, or says the rules hold. */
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
