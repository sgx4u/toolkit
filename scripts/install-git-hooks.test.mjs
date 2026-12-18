import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
    chmodSync,
    copyFileSync,
    mkdirSync,
    mkdtempSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const scriptPath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "install-git-hooks.mjs",
);

test("a successful lefthook install exits 0", (context) => {
    const result = runInstall(context, { lefthookStatus: 0 });

    assert.equal(result.status, 0);
});

test("a failed install exits 0 when core.hooksPath is already set", (context) => {
    const result = runInstall(context, {
        lefthookStatus: 1,
        hooksPath: ".husky",
    });

    assert.equal(result.status, 0);
    assert.match(result.stdout, /core\.hooksPath is already set/);
});

test("a failed install with no core.hooksPath exits with lefthook's status", (context) => {
    const result = runInstall(context, { lefthookStatus: 3 });

    assert.equal(result.status, 3);
});

/**
 * Runs a copy of the install script in a temporary repository whose
 * `lefthook` is a stand-in that exits with the given status.
 *
 * The user's and the system's git config are left out, so a `core.hooksPath`
 * set on the machine cannot change the result.
 */
function runInstall(context, { lefthookStatus, hooksPath }) {
    const root = mkdtempSync(path.join(tmpdir(), "sgx4u-hooks-"));
    context.after(() => rmSync(root, { recursive: true, force: true }));

    const binDirectory = path.join(root, "node_modules", ".bin");
    mkdirSync(binDirectory, { recursive: true });
    mkdirSync(path.join(root, "scripts"));
    copyFileSync(scriptPath, path.join(root, "scripts", "install.mjs"));
    writeFileSync(
        path.join(binDirectory, "lefthook.cmd"),
        `@exit /b ${lefthookStatus}\r\n`,
    );
    writeFileSync(
        path.join(binDirectory, "lefthook"),
        `#!/bin/sh\nexit ${lefthookStatus}\n`,
    );
    chmodSync(path.join(binDirectory, "lefthook"), 0o755);

    const emptyConfig = path.join(root, "empty.gitconfig");
    writeFileSync(emptyConfig, "");
    const env = {
        ...process.env,
        GIT_CONFIG_GLOBAL: emptyConfig,
        GIT_CONFIG_NOSYSTEM: "1",
    };

    spawnSync("git", ["init", "--quiet"], { cwd: root, env });
    if (hooksPath !== undefined) {
        spawnSync("git", ["config", "core.hooksPath", hooksPath], {
            cwd: root,
            env,
        });
    }

    return spawnSync(
        process.execPath,
        [path.join(root, "scripts", "install.mjs")],
        { cwd: root, env, encoding: "utf8" },
    );
}
