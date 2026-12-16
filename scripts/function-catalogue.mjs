/**
 * Writes the function catalogue of every package manual: the list of exports
 * in `docs/project/<package>/<nn>-functions.md`, made from the package's own
 * `packages/<package>/FUNCTIONS.md`.
 *
 * The list sits between `<!-- BEGIN GENERATED functions … -->` and
 * `<!-- END GENERATED functions -->` markers. It keeps each export's name,
 * its entry point when `FUNCTIONS.md` has a Subpath column, and its one-line
 * description, under the same area headings; parameters and return types stay
 * in `FUNCTIONS.md` and the guides, which the names link to. An export listed
 * twice (an overload) appears once.
 *
 * `pnpm tasks` runs `node scripts/function-catalogue.mjs`, which rewrites the
 * blocks. `pnpm lint:repo` runs it with `--check`, which writes nothing and
 * exits with 1 when a block is stale or a manual has no catalogue page.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { renderTable } from "./task-board.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "..");

const warning =
    "> 🤖 Generated from the package's `FUNCTIONS.md` by `pnpm tasks`. Do not edit by hand.";

/**
 * @typedef {object} CatalogueEntry
 * @property {string} heading The `##` area heading above the row; empty before the first one.
 * @property {string} name Export name.
 * @property {string | undefined} link Guide link, relative to the package folder.
 * @property {string | undefined} subpath Entry point, when the table has a Subpath column.
 * @property {string} description One-line description.
 */

/**
 * Rewrites, or with `check` only compares, the catalogue of every package
 * that has both a `FUNCTIONS.md` and a manual.
 *
 * @param {object} options
 * @param {string} options.rootDirectory The repository root.
 * @param {boolean} options.check True to write nothing.
 * @returns {{ problems: string[], stale: string[] }} Pages without markers, and the pages whose block changed or is stale.
 */
export function updateFunctionCatalogues({ rootDirectory, check }) {
    const problems = [];
    const stale = [];
    const packagesDirectory = path.join(rootDirectory, "packages");
    if (!existsSync(packagesDirectory)) return { problems, stale };
    for (const packageName of readdirSync(packagesDirectory).sort()) {
        const functionsPath = path.join(
            packagesDirectory,
            packageName,
            "FUNCTIONS.md",
        );
        const manualDirectory = path.join(
            rootDirectory,
            "docs",
            "project",
            packageName,
        );
        if (!existsSync(functionsPath) || !existsSync(manualDirectory)) {
            continue;
        }
        const pageName = readdirSync(manualDirectory).find((name) =>
            /^\d\d-functions\.md$/u.test(name),
        );
        if (pageName === undefined) {
            problems.push(
                `project/${packageName}/<nn>-functions.md is missing`,
            );
            continue;
        }
        const pagePath = `project/${packageName}/${pageName}`;
        const pageFile = path.join(manualDirectory, pageName);
        const packageDirectory = path.join(packagesDirectory, packageName);
        const entries = readCatalogue(readFileSync(functionsPath, "utf8")).map(
            (entry) => completeFromGuide(entry, packageDirectory),
        );
        const content = renderCatalogue(entries, packageName);
        const text = readFileSync(pageFile, "utf8");
        const next = replaceFunctionsBlock(text, content);
        if (next === undefined) {
            problems.push(
                `${pagePath}: there must be one <!-- BEGIN GENERATED functions … --> marker and one <!-- END GENERATED functions --> after it`,
            );
            continue;
        }
        if (next !== text) {
            stale.push(pagePath);
            if (!check) {
                writeFileSync(pageFile, next);
            }
        }
    }
    return { problems, stale };
}

/**
 * Reads the rows of every table in a `FUNCTIONS.md`, and each export that
 * has a `##` section of its own instead of a row (a factory, usually).
 *
 * @param {string} text `FUNCTIONS.md` text.
 * @returns {CatalogueEntry[]} One entry per export and entry point, in file order.
 */
export function readCatalogue(text) {
    const lines = text.replaceAll("\r\n", "\n").split("\n");
    const entries = [];
    const seen = new Set();
    let heading = "";
    let columns;
    for (const [index, line] of lines.entries()) {
        if (line.startsWith("## ")) {
            heading = line
                .slice(3)
                .trim()
                .replaceAll(/\[([^\]]*)\]\([^)]*\)/gu, "$1");
            columns = undefined;
            const section =
                /^\[?`([A-Za-z_$][\w$]*)`\]?(?:\(\.?\/?([^)]+)\))?$/u.exec(
                    line.slice(3).trim(),
                );
            if (section !== null && !seen.has(`${section[1]}\u0000undefined`)) {
                seen.add(`${section[1]}\u0000undefined`);
                entries.push({
                    heading,
                    name: section[1],
                    link: section[2],
                    subpath: undefined,
                    description: "",
                });
            }
            continue;
        }
        if (!line.startsWith("|")) {
            columns = undefined;
            continue;
        }
        const cells = splitRow(line);
        if (columns === undefined) {
            if (/^\|[\s|:-]+\|$/u.test(lines[index + 1] ?? "")) {
                columns = findColumns(cells);
            }
            continue;
        }
        if (columns === null || /^\|[\s|:-]+\|$/u.test(line)) {
            continue;
        }
        const entry = readEntry(cells, columns, heading);
        const key = `${entry?.name}\u0000${entry?.subpath}`;
        if (entry !== undefined && !seen.has(key)) {
            seen.add(key);
            entries.push(entry);
        }
    }
    return entries;
}

/**
 * Fills an entry's missing guide link and description from its guide: the
 * linked file, or the `<kebab-name>.md` file found under `src`. The
 * description is the first paragraph line after the guide's title.
 *
 * @param {CatalogueEntry} entry Entry from `readCatalogue`.
 * @param {string} packageDirectory The package folder.
 * @returns {CatalogueEntry} The entry, completed where a guide exists.
 */
function completeFromGuide(entry, packageDirectory) {
    if (entry.link !== undefined && entry.description !== "") {
        return entry;
    }
    const fileName = `${entry.name.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)}.md`;
    const guidePath =
        entry.link === undefined
            ? findFile(path.join(packageDirectory, "src"), fileName)
            : path.join(packageDirectory, entry.link);
    if (guidePath === undefined || !existsSync(guidePath)) {
        return entry;
    }
    const link = path
        .relative(packageDirectory, guidePath)
        .replaceAll("\\", "/");
    const lines = readFileSync(guidePath, "utf8")
        .replaceAll("\r\n", "\n")
        .split("\n");
    const title = lines.findIndex((line) => line.startsWith("# "));
    const summary = lines
        .slice(title + 1)
        .find((line) => line.trim() !== "" && !line.startsWith("#"))
        ?.trim();
    return {
        ...entry,
        link,
        description:
            entry.description === "" ? (summary ?? "") : entry.description,
    };
}

/**
 * Finds a file by name in a folder tree, in sorted order.
 *
 * @param {string} directory Folder to search.
 * @param {string} fileName File name.
 * @returns {string | undefined} The first match.
 */
function findFile(directory, fileName) {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort(
        (left, right) => left.name.localeCompare(right.name, "en"),
    )) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            const found = findFile(entryPath, fileName);
            if (found !== undefined) {
                return found;
            }
        } else if (entry.name === fileName) {
            return entryPath;
        }
    }
    return undefined;
}

/**
 * Splits a table row into cell texts, keeping an escaped `\|` inside a cell.
 *
 * @param {string} line Table row.
 * @returns {string[]} Cell texts with `\|` unescaped.
 */
function splitRow(line) {
    return line
        .trim()
        .replace(/^\|/u, "")
        .replace(/\|$/u, "")
        .split(/(?<!\\)\|/u)
        .map((cell) => cell.trim().replaceAll("\\|", "|"));
}

/**
 * Finds the name, subpath and description columns of a header row.
 *
 * @param {string[]} cells Header cells.
 * @returns {{ name: number, subpath: number, description: number } | null} Column indexes, or null for a table that lists no exports.
 */
function findColumns(cells) {
    const lower = cells.map((cell) => cell.toLowerCase());
    const name = lower.findIndex(
        (cell) => cell === "function" || cell === "name",
    );
    const description = lower.indexOf("description");
    if (name < 0 || description < 0) {
        return null;
    }
    return { name, subpath: lower.indexOf("subpath"), description };
}

/**
 * Reads one export from a body row.
 *
 * @param {string[]} cells Row cells.
 * @param {{ name: number, subpath: number, description: number }} columns Column indexes.
 * @param {string} heading Area heading.
 * @returns {CatalogueEntry | undefined} The entry, or undefined for a row without a name in backticks.
 */
function readEntry(cells, columns, heading) {
    const nameCell = cells[columns.name] ?? "";
    const name = /`([^`]+)`/u.exec(nameCell)?.[1];
    if (name === undefined) {
        return undefined;
    }
    const link = /\]\(\.?\/?([^)]+)\)/u.exec(nameCell)?.[1];
    const subpath =
        columns.subpath < 0
            ? undefined
            : /`([^`]+)`/u.exec(cells[columns.subpath] ?? "")?.[1];
    return {
        heading,
        name,
        link,
        subpath,
        description: cells[columns.description] ?? "",
    };
}

/**
 * Renders the catalogue: one table per area heading, in file order.
 *
 * @param {CatalogueEntry[]} entries Entries from `readCatalogue`.
 * @param {string} packageName Folder name of the package.
 * @returns {string} Markdown for the block.
 */
export function renderCatalogue(entries, packageName) {
    const withSubpath = entries.some((entry) => entry.subpath !== undefined);
    const sections = [];
    for (const entry of entries) {
        const last = sections.at(-1);
        if (last !== undefined && last.heading === entry.heading) {
            last.entries.push(entry);
        } else {
            sections.push({ heading: entry.heading, entries: [entry] });
        }
    }
    return sections
        .map(({ heading, entries: sectionEntries }) => {
            const header = withSubpath
                ? ["Function", "Import from", "What it does"]
                : ["Function", "What it does"];
            const rows = sectionEntries.map((entry) => {
                const name =
                    entry.link === undefined
                        ? `\`${entry.name}\``
                        : `[\`${entry.name}\`](../../../packages/${packageName}/${entry.link})`;
                return withSubpath
                    ? [name, `\`${entry.subpath ?? ""}\``, entry.description]
                    : [name, entry.description];
            });
            const table = renderTable([header, ...rows]);
            return heading === "" ? table : `### ${heading}\n\n${table}`;
        })
        .join("\n\n");
}

/**
 * Puts `content` between the `functions` markers, keeping every other byte.
 *
 * @param {string} text Page text.
 * @param {string} content Block content.
 * @returns {string | undefined} The new text, or undefined when the markers are missing or repeated.
 */
export function replaceFunctionsBlock(text, content) {
    const begins = [
        ...text.matchAll(/<!-- BEGIN GENERATED functions(?=[:\s])[^>]*-->/gu),
    ];
    const ends = [...text.matchAll(/<!-- END GENERATED functions -->/gu)];
    if (
        begins.length !== 1 ||
        ends.length !== 1 ||
        ends[0].index < begins[0].index
    ) {
        return undefined;
    }
    const start = begins[0].index + begins[0][0].length;
    const end = ends[0].index;
    const block = `\n\n${warning}\n\n${content}\n\n`;
    if (text.slice(start, end).replaceAll("\r\n", "\n") === block) {
        return text;
    }
    const first = text.indexOf("\n");
    const windows = first > 0 && text[first - 1] === "\r";
    return (
        text.slice(0, start) +
        (windows ? block.replaceAll("\n", "\r\n") : block) +
        text.slice(end)
    );
}

function main() {
    const check = process.argv.includes("--check");
    const { problems, stale } = updateFunctionCatalogues({
        rootDirectory: repositoryRoot,
        check,
    });
    for (const problem of problems) {
        console.error(`function-catalogue: docs/${problem}`);
    }
    if (problems.length > 0) {
        process.exitCode = 1;
        return;
    }
    if (check) {
        for (const page of stale) {
            console.error(
                `function-catalogue: docs/${page} is stale; run pnpm tasks.`,
            );
        }
        console.log(`function-catalogue: ${stale.length} stale block(s).`);
        process.exitCode = stale.length > 0 ? 1 : 0;
        return;
    }
    console.log(`function-catalogue: ${stale.length} block(s) updated.`);
    for (const page of stale) {
        console.log(`    docs/${page}`);
    }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
    main();
}
