/**
 * Writes each package's function lists from the JSDoc summaries, so a
 * summary is written once. `pnpm functions` runs it; `--check` writes nothing
 * and fails when a list is stale, and `pnpm lint:repo` runs that.
 *
 * - `FUNCTIONS.md`: one row per function the entry exports, in name order,
 *   linked to its source file.
 * - `README.md`: under `<h2 id="functions">`, each list line that starts with
 *   a function name gets its link and summary. The link is a full GitHub
 *   address, because npm shows the README away from the repository, where a
 *   relative link leads nowhere. It points at the library's release branch,
 *   `release/<package>/v<major>`, which holds the newest release of that
 *   major, and every other link in the README to a file of the library is
 *   moved to the same branch. The grouping is written by hand; a missing
 *   section, a function that is missing from the list, or a name that is not
 *   an export, is an error.
 *
 * A private package and a package without a `FUNCTIONS.md` are skipped.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { format, resolveConfig } from "prettier";
import { toReleaseBranch } from "./release-line.mjs";
import {
    listEntryFiles,
    listFunctionExports,
    readFunctionDoc,
} from "./check-package-rules.mjs";

const readmeLinePattern = /^- \[`(\w+)`\]\([^)]*\).*$/;

/**
 * Builds the lists of every package under `<root>/packages`.
 *
 * @param {string} root Repository root.
 * @returns {Promise<{ files: Record<string, string>, problems: string[] }>} The wanted content of each file by absolute path, and what could not be built.
 */
export async function buildFunctionIndexes(root) {
    /** @type {Record<string, string>} */
    const files = {};
    /** @type {string[]} */
    const problems = [];
    const packagesDirectory = path.join(root, "packages");
    if (!existsSync(packagesDirectory)) return { files, problems };

    for (const entry of readdirSync(packagesDirectory, {
        withFileTypes: true,
    })) {
        const directory = path.join(packagesDirectory, entry.name);
        const manifestPath = path.join(directory, "package.json");
        const functionsPath = path.join(directory, "FUNCTIONS.md");
        if (!existsSync(manifestPath) || !existsSync(functionsPath)) continue;
        const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
        if (manifest.private) continue;

        // A function that two entries export is listed once.
        const exported = [
            ...new Map(
                listEntryFiles(directory, manifest)
                    .flatMap(listFunctionExports)
                    .map((item) => [item.name, item]),
            ).values(),
        ];
        const hasTypeFiles = exported.some(({ source }) =>
            existsSync(source.replace(/\.ts$/, ".type.ts")),
        );
        const functions = exported
            .map(({ name, source }) => ({
                name,
                link: `./${path.relative(directory, source).split(path.sep).join("/")}`,
                summary: readFunctionDoc(source, name)?.summary ?? "",
            }))
            .sort((a, b) => (a.name < b.name ? -1 : 1));

        files[functionsPath] = await formatMarkdown(
            functionsPath,
            renderFunctionsFile(manifest.name, functions, hasTypeFiles),
        );

        const readmePath = path.join(directory, "README.md");
        if (existsSync(readmePath)) {
            const release = readReleaseAddress(manifest);
            const readme = renderReadme(
                readFileSync(readmePath, "utf8"),
                functions.map((entry) => ({
                    ...entry,
                    link: toReleaseLink(release, entry.link),
                })),
            );
            files[readmePath] = await formatMarkdown(
                readmePath,
                moveLinksToRelease(readme.text, release),
            );
            problems.push(
                ...readme.problems.map(
                    (problem) => `${manifest.name} README.md: ${problem}`,
                ),
            );
        }
    }
    return { files, problems };
}

/**
 * @typedef {{ name: string, link: string, summary: string }} FunctionEntry
 */

/**
 * @typedef {{ repository: string, branch: string, directory: string }} ReleaseAddress
 */

/**
 * Reads where a library's release branch is on GitHub.
 *
 * @param {{ name?: unknown, version?: unknown, repository?: unknown }} manifest The library's `package.json`.
 * @returns {ReleaseAddress | undefined} The repository address, the release branch and the library folder in the repository. `undefined` when the manifest names no GitHub repository with a `directory`, or has no version.
 * @example
 * readReleaseAddress({ name: "@sgx4u/array", version: "1.4.2", repository: { url: "git+https://github.com/sgx4u/toolkit.git", directory: "packages/array" } })
 * // { repository: "https://github.com/sgx4u/toolkit", branch: "release/array/v1", directory: "packages/array" }
 */
function readReleaseAddress(manifest) {
    const { name, version, repository } = manifest;
    if (
        typeof name !== "string" ||
        typeof version !== "string" ||
        typeof repository !== "object" ||
        repository === null
    ) {
        return undefined;
    }
    const { url, directory } = /** @type {Record<string, unknown>} */ (
        repository
    );
    const address =
        typeof url === "string"
            ? /^(?:git\+)?(https:\/\/github\.com\/[^/]+\/[^/]+?)(?:\.git)?$/.exec(
                  url,
              )?.[1]
            : undefined;
    if (address === undefined || typeof directory !== "string") {
        return undefined;
    }
    return {
        repository: address,
        branch: toReleaseBranch({ name, version }),
        directory,
    };
}

/**
 * Turns a link relative to the library folder into its address on the
 * release branch.
 *
 * @param {ReleaseAddress | undefined} release
 * @param {string} link A link that starts with `./`.
 * @returns {string} The file's address on GitHub, or `link` when there is no release address.
 * @example
 * toReleaseLink(release, "./src/chunk/chunk.ts")
 * // "https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/src/chunk/chunk.ts"
 */
function toReleaseLink(release, link) {
    if (release === undefined) return link;
    return `${release.repository}/blob/${release.branch}/${release.directory}/${link.slice(2)}`;
}

/**
 * Moves every GitHub link to a file of the library onto the release branch,
 * whichever branch it named.
 *
 * @param {string} text The README.
 * @param {ReleaseAddress | undefined} release
 * @returns {string}
 * @example
 * moveLinksToRelease("(https://github.com/sgx4u/toolkit/blob/develop/packages/array/FUNCTIONS.md)", release)
 * // "(https://github.com/sgx4u/toolkit/blob/release/array/v1/packages/array/FUNCTIONS.md)"
 */
function moveLinksToRelease(text, release) {
    if (release === undefined) return text;
    const { repository, branch, directory } = release;
    return text
        .split(`${repository}/`)
        .map((part, index) =>
            index === 0
                ? part
                : part.replace(
                      new RegExp(
                          `^(blob|tree)/[\\w./-]+?/${directory}(?=[/)"#\\s]|$)`,
                      ),
                      `$1/${branch}/${directory}`,
                  ),
        )
        .join(`${repository}/`);
}

/**
 * Renders the `FUNCTIONS.md` table.
 *
 * @param {string} packageName
 * @param {FunctionEntry[]} functions
 * @param {boolean} hasTypeFiles Whether a function has a `.type.ts` beside it.
 * @returns {string}
 */
function renderFunctionsFile(packageName, functions, hasTypeFiles) {
    const typeFiles = hasTypeFiles
        ? ", and the type file beside it documents each argument"
        : "";
    const rows = functions.map(
        ({ name, link, summary }) =>
            `| [\`${name}\`](${link}) | ${summary.replaceAll("|", String.raw`\|`)} |`,
    );
    return [
        "# Function reference",
        "",
        `Every function \`${packageName}\` exports. \`pnpm functions\` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples${typeFiles}.`,
        "",
        "| Function | What it does |",
        "| --- | --- |",
        ...rows,
        "",
    ].join("\n");
}

/**
 * Rewrites each function line of the README's function list from its JSDoc.
 *
 * @param {string} text The README as it is.
 * @param {FunctionEntry[]} functions
 * @returns {{ text: string, problems: string[] }}
 */
function renderReadme(text, functions) {
    const lines = text.split(/\r?\n/);
    const start = lines.findIndex((line) =>
        line.includes('<h2 id="functions">'),
    );
    if (start === -1) {
        return {
            text,
            problems: ['there is no <h2 id="functions"> section'],
        };
    }
    const next = lines.findIndex(
        (line, index) => index > start && line.startsWith("<h2 "),
    );
    const end = next === -1 ? lines.length : next;

    const byName = new Map(functions.map((entry) => [entry.name, entry]));
    /** @type {string[]} */
    const seen = [];
    /** @type {string[]} */
    const problems = [];
    for (let index = start; index < end; index += 1) {
        const name = readmeLinePattern.exec(lines[index])?.[1];
        if (name === undefined) continue;
        const entry = byName.get(name);
        if (entry === undefined) {
            problems.push(`${name} is listed but is not an export`);
            continue;
        }
        if (seen.includes(name)) problems.push(`${name} is listed twice`);
        seen.push(name);
        lines[index] = `- [\`${name}\`](${entry.link}) — ${entry.summary}`;
    }
    for (const { name } of functions) {
        if (!seen.includes(name)) {
            problems.push(`${name} is not in the list of functions`);
        }
    }
    return { text: lines.join("\n"), problems };
}

/**
 * Formats Markdown with the Prettier config that applies to `file`.
 *
 * @param {string} file
 * @param {string} text
 * @returns {Promise<string>}
 */
async function formatMarkdown(file, text) {
    return format(text, { ...(await resolveConfig(file)), filepath: file });
}

/** Writes the function lists, or with `--check` fails when one is stale. */
async function main() {
    const root = path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        "..",
    );
    const checkOnly = process.argv.includes("--check");
    const { files, problems } = await buildFunctionIndexes(root);

    const stale = Object.entries(files).filter(
        ([file, text]) => normalise(readFileSync(file, "utf8")) !== text,
    );
    if (!checkOnly) {
        for (const [file, text] of stale) writeFileSync(file, text);
    }
    const messages = [
        ...problems,
        ...(checkOnly
            ? stale.map(
                  ([file]) =>
                      `${path.relative(root, file).split(path.sep).join("/")} is stale: run \`pnpm functions\``,
              )
            : []),
    ];
    if (messages.length > 0) {
        console.error(messages.join("\n"));
        process.exitCode = 1;
        return;
    }
    console.log(
        checkOnly
            ? "The function lists are up to date."
            : `Wrote ${stale.length} function list file(s).`,
    );
}

/**
 * Turns CRLF line endings into LF.
 *
 * @param {string} text
 * @returns {string}
 */
function normalise(text) {
    return text.replaceAll("\r\n", "\n");
}

if (
    process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    await main();
}
