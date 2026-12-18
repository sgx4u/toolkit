/**
 * Runs pnpm from a repo script, also on Windows.
 *
 * On Windows `pnpm` is a `pnpm.cmd` shim, and Node refuses to spawn a `.cmd`
 * without a shell. Under `pnpm run`, `npm_execpath` names pnpm's JavaScript
 * entry, so that is run with this Node and no shell. Otherwise Windows runs
 * `pnpm` through a shell with every argument double-quoted.
 */

import { spawnSync } from "node:child_process";

/**
 * Runs pnpm with the given arguments and waits for it to finish.
 *
 * @param {string[]} pnpmArguments Arguments after `pnpm`, unquoted.
 * @param {import("node:child_process").SpawnSyncOptions} [options] Passed to `spawnSync`.
 * @returns {import("node:child_process").SpawnSyncReturns<string | Buffer>}
 * @example
 * const result = runPnpmSync(["--version"], { encoding: "utf8" })
 */
export function runPnpmSync(pnpmArguments, options = {}) {
    const entryPath = process.env.npm_execpath;
    if (entryPath !== undefined && /pnpm\.[cm]?js$/i.test(entryPath)) {
        return spawnSync(
            process.execPath,
            [entryPath, ...pnpmArguments],
            options,
        );
    }
    if (process.platform === "win32") {
        // `pnpm` stays unquoted: cmd does not find a quoted name on PATH.
        const quotedArguments = pnpmArguments.map(
            (argument) => `"${argument}"`,
        );
        const commandLine = ["pnpm", ...quotedArguments].join(" ");
        return spawnSync(commandLine, { ...options, shell: true });
    }
    return spawnSync("pnpm", pnpmArguments, options);
}
