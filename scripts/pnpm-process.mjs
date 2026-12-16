/**
 * Starts pnpm from a repo script in a way that also works on Windows.
 *
 * On Windows, `pnpm` on PATH is often a `pnpm.cmd` shim, and since the Node
 * fix for CVE-2024-27980 a spawn without a shell refuses to run a `.cmd`
 * file (it fails with EINVAL). The real `pnpm.exe` sits in a versioned
 * folder that moves on update, so adding it to PATH is not a stable fix.
 *
 * The order is:
 *
 * 1. `npm_execpath` names the pnpm that started the current script. When it
 *    is a JavaScript entry (`pnpm.mjs` from corepack or npm, `pnpm.cjs`),
 *    run it with this Node (`process.execPath`). When it is a native
 *    executable (`pnpm.exe`), run it directly. This uses the same pnpm
 *    version as the caller and needs no shell.
 * 2. Otherwise, on Windows, run `pnpm` through `cmd.exe` with every argument
 *    double-quoted, so the `.cmd` shim is found through PATHEXT.
 * 3. Otherwise run `pnpm` directly, exactly as before.
 *
 * On Linux and macOS, `pnpm` is a real executable or a script with a
 * shebang, so step 1 changes which file starts pnpm but not what it does,
 * and the command stays `pnpm` when `npm_execpath` is not set.
 */

import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * @typedef {object} PnpmCommand
 * @property {string} file Executable to start.
 * @property {string[]} args Arguments before the caller's pnpm arguments.
 * @property {boolean} shell Whether to run through a shell.
 */

/**
 * Whether a path names a pnpm JavaScript entry.
 *
 * @param {string} execPath
 * @returns {boolean}
 */
function isPnpmJavaScriptEntry(execPath) {
    return /[\\/]pnpm\.(c|m)?js$/i.test(execPath);
}

/**
 * Whether a path names a native pnpm executable.
 *
 * @param {string} execPath
 * @returns {boolean}
 */
function isPnpmNativeExecutable(execPath) {
    return /[\\/]pnpm\.exe$/i.test(execPath);
}

/**
 * Decides how to start pnpm.
 *
 * @param {{ execPath?: string | undefined, platform?: NodeJS.Platform, nodePath?: string }} [environment] Overrides for tests. Defaults are `process.env.npm_execpath`, `process.platform` and `process.execPath`.
 * @returns {PnpmCommand}
 * @example
 * resolvePnpmCommand({ execPath: "C:\\pnpm\\bin\\pnpm.mjs", platform: "win32", nodePath: "C:\\node\\node.exe" })
 * // { file: "C:\\node\\node.exe", args: ["C:\\pnpm\\bin\\pnpm.mjs"], shell: false }
 */
export function resolvePnpmCommand(environment = {}) {
    const execPath =
        "execPath" in environment
            ? environment.execPath
            : process.env.npm_execpath;
    const platform = environment.platform ?? process.platform;
    const nodePath = environment.nodePath ?? process.execPath;

    if (typeof execPath === "string" && isPnpmJavaScriptEntry(execPath)) {
        return { file: nodePath, args: [execPath], shell: false };
    }
    if (typeof execPath === "string" && isPnpmNativeExecutable(execPath)) {
        return { file: execPath, args: [], shell: false };
    }
    if (platform === "win32") {
        return { file: "pnpm", args: [], shell: true };
    }
    return { file: "pnpm", args: [], shell: false };
}

/**
 * Quotes one argument for `cmd.exe`.
 *
 * `cmd.exe` treats `&`, `|`, `<`, `>`, `^`, `(`, `)` and spaces as special
 * outside double quotes. Double quotes are removed from the argument, since
 * `cmd.exe` has no escape for a quote inside a quoted string. Every argument
 * these scripts pass is a fixed flag, a package name from a manifest, or a
 * file path from git.
 *
 * @param {string} argument
 * @returns {string}
 */
export function quoteForCmd(argument) {
    return `"${argument.replaceAll('"', "")}"`;
}

/**
 * Runs pnpm with the given arguments and waits for it to finish.
 *
 * Same result shape as `spawnSync`. When pnpm runs through `cmd.exe`, the
 * arguments are quoted here, so pass them unquoted.
 *
 * @param {string[]} pnpmArguments Arguments after `pnpm`, such as `["pack", "--dry-run"]`.
 * @param {import("node:child_process").SpawnSyncOptions} [options] Passed to `spawnSync`. `shell` is set by this function.
 * @returns {import("node:child_process").SpawnSyncReturns<string | Buffer>}
 * @example
 * const result = runPnpmSync(["--version"], { encoding: "utf8" })
 */
export function runPnpmSync(pnpmArguments, options = {}) {
    const command = resolvePnpmCommand();
    if (command.shell) {
        const line = [command.file, ...pnpmArguments]
            .map(quoteForCmd)
            .join(" ");
        return spawnSync(line, { ...options, shell: true });
    }
    return spawnSync(command.file, [...command.args, ...pnpmArguments], {
        ...options,
        shell: false,
    });
}

const isCommandLine =
    process.argv[1] !== undefined &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCommandLine) {
    const result = runPnpmSync(process.argv.slice(2), { stdio: "inherit" });
    process.exit(result.status ?? 1);
}
