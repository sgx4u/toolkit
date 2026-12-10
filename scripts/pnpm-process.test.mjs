/**
 * Checks how the pnpm helper picks the executable, without starting pnpm.
 * The platform and `npm_execpath` are passed in, so the Windows cases run on
 * any machine.
 */

import assert from "node:assert/strict";
import test from "node:test";
import { quoteForCmd, resolvePnpmCommand } from "./pnpm-process.mjs";

const nodePath = "/usr/bin/node";

test("a JavaScript pnpm entry runs through this Node, on Windows too", () => {
    for (const execPath of [
        "/home/me/.cache/corepack/v1/pnpm/11.25.0/bin/pnpm.mjs",
        "C:\\Users\\me\\AppData\\Local\\pnpm\\bin\\pnpm.cjs",
        "/usr/lib/node_modules/pnpm/bin/pnpm.js",
    ]) {
        for (const platform of /** @type {NodeJS.Platform[]} */ ([
            "linux",
            "win32",
        ])) {
            assert.deepEqual(
                resolvePnpmCommand({ execPath, platform, nodePath }),
                { file: nodePath, args: [execPath], shell: false },
                `${execPath} ${platform}`,
            );
        }
    }
});

test("a native pnpm.exe entry runs directly, without a shell", () => {
    const execPath =
        "C:\\Users\\me\\AppData\\Local\\pnpm\\global\\v11\\abc\\node_modules\\.bin\\pnpm.exe";
    assert.deepEqual(
        resolvePnpmCommand({ execPath, platform: "win32", nodePath }),
        { file: execPath, args: [], shell: false },
    );
});

test("without npm_execpath, Windows runs pnpm through the shell", () => {
    assert.deepEqual(
        resolvePnpmCommand({
            execPath: undefined,
            platform: "win32",
            nodePath,
        }),
        { file: "pnpm", args: [], shell: true },
    );
});

test("without npm_execpath, Linux and macOS run pnpm directly as before", () => {
    for (const platform of /** @type {NodeJS.Platform[]} */ ([
        "linux",
        "darwin",
    ])) {
        assert.deepEqual(
            resolvePnpmCommand({ execPath: undefined, platform, nodePath }),
            { file: "pnpm", args: [], shell: false },
        );
    }
});

test("an npm_execpath that is not pnpm is ignored", () => {
    for (const execPath of ["/usr/lib/node_modules/npm/bin/npm-cli.js", ""]) {
        assert.deepEqual(
            resolvePnpmCommand({ execPath, platform: "linux", nodePath }),
            { file: "pnpm", args: [], shell: false },
        );
        assert.deepEqual(
            resolvePnpmCommand({ execPath, platform: "win32", nodePath }),
            { file: "pnpm", args: [], shell: true },
        );
    }
});

test("cmd.exe arguments are double-quoted and lose embedded quotes", () => {
    assert.equal(quoteForCmd("--dry-run"), '"--dry-run"');
    assert.equal(quoteForCmd("@sgx4u/date-time"), '"@sgx4u/date-time"');
    assert.equal(quoteForCmd("a & b"), '"a & b"');
    assert.equal(quoteForCmd('say "hi"'), '"say hi"');
});
