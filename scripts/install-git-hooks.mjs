/**
 * Installs Lefthook from the package `prepare` script.
 *
 * `pnpm install` runs this file. A successful Lefthook install exits 0.
 * When `core.hooksPath` is already set, Lefthook's install fails and this
 * script still exits 0, so install succeeds for a checkout that already
 * chose its hook directory. Any other Lefthook failure exits with
 * Lefthook's status.
 */

import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
);

// The repository's own Lefthook is run by path, so the result does not depend
// on what `PATH` holds. Windows runs the `.cmd` shim, and spawn needs a shell
// to launch it; the path is quoted because the shell splits a checkout path
// with a space in it.
const lefthookPath = path.join(
    repositoryRoot,
    "node_modules",
    ".bin",
    "lefthook",
);
const lefthookExecutable =
    process.platform === "win32" ? `"${lefthookPath}.cmd"` : lefthookPath;

const lefthook = spawnSync(lefthookExecutable, ["install"], {
    stdio: "inherit",
    shell: process.platform === "win32",
});
if (lefthook.status === 0) {
    process.exit(0);
}

const hooksPath = spawnSync("git", ["config", "--get", "core.hooksPath"], {
    encoding: "utf8",
});
if ((hooksPath.stdout ?? "").trim().length > 0) {
    console.log(
        "core.hooksPath is already set, so lefthook did not replace it. Commit hooks stay with the existing hook path.",
    );
    process.exit(0);
}

process.exit(lefthook.status ?? 1);
