/**
 * Loads the built entries of a package in headless Chrome.
 *
 * `pnpm browser:smoke <name>` builds the package and serves the files in its
 * `dist`. One page imports every entry of `exports` and runs the call that
 * `scripts/browser-smoke.json` lists for it. An entry fails when it does not
 * load, when the call throws, and when the result is not the expected one.
 * With no name it runs every listed package.
 *
 * Without Chrome the command says so and passes, so it is a laptop check and
 * not a CI gate. `CHROME_PATH` names a Chrome or Chromium in another place.
 */

import { spawn } from "node:child_process";
import {
    existsSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { runPnpmSync } from "./pnpm-process.mjs";
import {
    listWorkspacePackages,
    selectPackages,
} from "./workspace-packages.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "..");

const pageTimeout = 60_000;

export const noChromeMessage =
    "No Chrome was found, so the browser smoke is skipped. Set CHROME_PATH to run it.";

/**
 * @typedef {import("./workspace-packages.mjs").WorkspacePackage} WorkspacePackage
 */

/**
 * @typedef {object} SmokeCall
 * @property {string} call JavaScript expression. `entry` is the module. A promise is awaited.
 * @property {unknown} expected The result, as JSON.
 */

/**
 * @typedef {object} EntryOutcome What the page reports for one entry.
 * @property {unknown} [value] Result of the call.
 * @property {string} [error]
 */

/**
 * Finds Chrome.
 *
 * @param {{ environment?: Record<string, string | undefined>, platform?: NodeJS.Platform, exists?: (file: string) => boolean }} [options] Overrides for tests.
 * @returns {string | undefined}
 * @throws {Error} When `CHROME_PATH` names a file that does not exist.
 */
export function findChrome({
    environment = process.env,
    platform = process.platform,
    exists = existsSync,
} = {}) {
    const chosen = environment.CHROME_PATH;
    if (chosen) {
        if (!exists(chosen)) {
            throw new Error(`CHROME_PATH names no file: ${chosen}.`);
        }
        return chosen;
    }

    /** @type {string[]} */
    let candidates;
    if (platform === "win32") {
        candidates = [
            environment.PROGRAMFILES,
            environment["PROGRAMFILES(X86)"],
            environment.LOCALAPPDATA,
        ]
            .filter((folder) => folder !== undefined)
            .map((folder) =>
                path.win32.join(folder, "Google/Chrome/Application/chrome.exe"),
            );
    } else if (platform === "darwin") {
        candidates = [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
        ];
    } else {
        candidates = [
            "/usr/bin/google-chrome",
            "/usr/bin/google-chrome-stable",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
        ];
    }
    return candidates.find((file) => exists(file));
}

/**
 * Reads the calls of every package. Without the list file there are none.
 *
 * @returns {Record<string, Record<string, SmokeCall>>} Calls per package folder name and entry.
 */
export function readSmokeCalls() {
    const listPath = path.join(scriptDirectory, "browser-smoke.json");
    if (!existsSync(listPath)) return {};
    return JSON.parse(readFileSync(listPath, "utf8"));
}

/**
 * Lists the built file of each entry of a package.
 *
 * @param {WorkspacePackage} workspacePackage
 * @returns {Record<string, string>} Paths such as `./dist/index.js` per entry. An entry without a build is left out.
 */
export function listBuiltEntries({ directory }) {
    const { exports = {} } = JSON.parse(
        readFileSync(path.join(directory, "package.json"), "utf8"),
    );
    return Object.fromEntries(
        Object.entries(exports)
            .map(([entry, target]) => [entry, target.import?.default])
            .filter(([, file]) => file !== undefined),
    );
}

/**
 * Compares what the page reports with the expected results.
 *
 * @param {Record<string, SmokeCall>} calls Calls per entry.
 * @param {Record<string, EntryOutcome>} outcomes Outcomes per entry.
 * @returns {{ entry: string, problem: string | undefined }[]}
 */
export function compareOutcomes(calls, outcomes) {
    return Object.entries(calls).map(([entry, { call, expected }]) => {
        const { value, error } = outcomes[entry] ?? {
            error: "the page did not report this entry",
        };
        if (error !== undefined) return { entry, problem: error };
        if (isDeepStrictEqual(value, expected)) {
            return { entry, problem: undefined };
        }
        return {
            entry,
            problem: `${call} returned ${JSON.stringify(value)}, expected ${JSON.stringify(expected)}`,
        };
    });
}

/**
 * Runs the calls of one built package in Chrome.
 *
 * @param {WorkspacePackage} workspacePackage
 * @param {string} chromePath
 * @returns {Promise<{ entry: string, problem: string | undefined }[]>} One result per entry of the package.
 */
export async function smokePackage(workspacePackage, chromePath) {
    const { name, directory } = workspacePackage;
    const calls = readSmokeCalls()[path.basename(directory)] ?? {};
    const outcomes = await runPage(createPage(name, calls), chromePath);
    const results = compareOutcomes(calls, outcomes);
    const missing = Object.keys(listBuiltEntries(workspacePackage))
        .filter((entry) => calls[entry] === undefined)
        .map((entry) => ({
            entry,
            problem: "scripts/browser-smoke.json has no call for this entry",
        }));
    return [...results, ...missing];
}

/**
 * Writes the page that imports each entry by its public name.
 *
 * @param {string} packageName
 * @param {Record<string, SmokeCall>} calls
 * @returns {string} HTML.
 */
function createPage(packageName, calls) {
    // A package may import another one, so the map holds the whole workspace.
    const imports = Object.fromEntries(
        listWorkspacePackages(repositoryRoot).flatMap((workspacePackage) =>
            Object.entries(listBuiltEntries(workspacePackage)).map(
                ([entry, file]) => [
                    path.posix.join(workspacePackage.name, entry),
                    path.posix.join(
                        "/",
                        path.basename(workspacePackage.directory),
                        file,
                    ),
                ],
            ),
        ),
    );
    const entries = Object.entries(calls).map(([entry, { call }]) => ({
        entry,
        specifier: path.posix.join(packageName, entry),
        call,
    }));
    return `<!doctype html>
<meta charset="utf-8">
<script type="importmap">${toScriptJson({ imports })}</script>
<script type="module">
const outcomes = {};
for (const { entry, specifier, call } of ${toScriptJson(entries)}) {
    try {
        const module = await import(specifier);
        const value = await new Function("entry", "return (" + call + ");")(module);
        outcomes[entry] = { value };
    } catch (error) {
        outcomes[entry] = { error: String(error) };
    }
}
await fetch("/outcomes", { method: "POST", body: JSON.stringify(outcomes) });
</script>
`;
}

/**
 * @param {unknown} value
 * @returns {string} JSON that cannot close the script element around it.
 */
function toScriptJson(value) {
    return JSON.stringify(value).replaceAll("<", "\\u003c");
}

/**
 * Serves the page and the built files, and waits for the page to report.
 *
 * @param {string} page HTML.
 * @param {string} chromePath
 * @returns {Promise<Record<string, EntryOutcome>>}
 */
async function runPage(page, chromePath) {
    const builtFiles = listBuiltFiles();
    const server = createServer();
    await new Promise((resolve) => {
        server.listen(0, "127.0.0.1", () => resolve(undefined));
    });
    const { port } = /** @type {import("node:net").AddressInfo} */ (
        server.address()
    );
    const profile = mkdtempSync(path.join(tmpdir(), "browser-smoke-"));
    const chrome = spawn(
        chromePath,
        [
            "--headless=new",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-background-networking",
            "--disable-extensions",
            `--user-data-dir=${profile}`,
            `http://127.0.0.1:${port}/`,
        ],
        { stdio: "ignore" },
    );
    const closed = new Promise((resolve) => {
        chrome.once("close", resolve);
        chrome.once("error", resolve);
    });

    try {
        return await new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                reject(
                    new Error(
                        `The page did not report within ${pageTimeout / 1000} seconds.`,
                    ),
                );
            }, pageTimeout);
            chrome.once("error", reject);
            server.on("request", (request, response) => {
                if (request.method !== "POST") {
                    serveFile(page, builtFiles, request.url ?? "/", response);
                    return;
                }

                let body = "";
                request.setEncoding("utf8");
                request.on("data", (chunk) => {
                    body += chunk;
                });
                request.on("end", () => {
                    response.end();
                    clearTimeout(timer);
                    resolve(JSON.parse(body));
                });
            });
        });
    } finally {
        chrome.kill();
        await closed;
        server.closeAllConnections();
        server.close();
        // Chrome's child processes may hold the profile for a moment.
        rmSync(profile, { recursive: true, force: true, maxRetries: 20 });
    }
}

/**
 * Lists the JavaScript files in the `dist` of every package.
 *
 * The server answers only with these, so a request cannot name another file.
 *
 * @returns {Map<string, string>} Absolute path per URL, such as `/array/dist/index.js`.
 */
function listBuiltFiles() {
    /** @type {Map<string, string>} */
    const files = new Map();
    for (const { directory } of listWorkspacePackages(repositoryRoot)) {
        const distDirectory = path.join(directory, "dist");
        if (!existsSync(distDirectory)) continue;

        for (const file of readdirSync(distDirectory, {
            recursive: true,
            encoding: "utf8",
        })) {
            if (!file.endsWith(".js")) continue;

            const url = path.posix.join(
                "/",
                path.basename(directory),
                "dist",
                file.replaceAll(path.sep, "/"),
            );
            files.set(url, path.join(distDirectory, file));
        }
    }
    return files;
}

/**
 * Answers with the page, or with a JavaScript file from a package's `dist`.
 *
 * @param {string} page
 * @param {Map<string, string>} builtFiles Absolute path per URL.
 * @param {string} url
 * @param {import("node:http").ServerResponse} response
 */
function serveFile(page, builtFiles, url, response) {
    if (url === "/") {
        response.setHeader("Content-Type", "text/html");
        response.end(page);
        return;
    }

    const file = builtFiles.get(url);
    if (file === undefined) {
        response.statusCode = 404;
        response.end();
        return;
    }
    response.setHeader("Content-Type", "text/javascript");
    response.end(readFileSync(file));
}

async function main() {
    const allPackages = listWorkspacePackages(repositoryRoot);
    const calls = readSmokeCalls();
    const commandArguments = process.argv.slice(2);
    const selected = selectPackages(commandArguments, allPackages);
    if (selected.length === 0) {
        console.log("No packages to smoke.");
        return;
    }
    const listed = selected.filter(
        ({ directory }) => calls[path.basename(directory)] !== undefined,
    );
    if (listed.length === 0) {
        throw new Error(
            `scripts/browser-smoke.json has no call for ${selected.map(({ name }) => name).join(", ")}.`,
        );
    }

    const chromePath = findChrome();
    if (chromePath === undefined) {
        console.log(noChromeMessage);
        return;
    }

    const build = runPnpmSync(
        [
            "exec",
            "turbo",
            "run",
            "build",
            ...listed.map(({ name }) => `--filter=${name}`),
            "--output-logs=errors-only",
        ],
        { cwd: repositoryRoot, stdio: "inherit" },
    );
    if (build.status !== 0) throw new Error("The build failed.");

    for (const workspacePackage of listed) {
        for (const { entry, problem } of await smokePackage(
            workspacePackage,
            chromePath,
        )) {
            const specifier = path.posix.join(workspacePackage.name, entry);
            if (problem === undefined) {
                console.log(`${specifier}: pass`);
            } else {
                console.error(`${specifier}: FAIL  ${problem}`);
                process.exitCode = 1;
            }
        }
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
