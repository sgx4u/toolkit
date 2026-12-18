import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { runPnpmSync } from "./pnpm-process.mjs";

test("the real pnpm starts and prints its version", () => {
    const result = runPnpmSync(["--version"], { encoding: "utf8" });
    assert.equal(result.status, 0);
    assert.match(String(result.stdout), /^\d+\.\d+\.\d+/);
});

test("a JavaScript npm_execpath is run with this Node and the arguments", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "sgx4u-pnpm-"));
    try {
        const entryPath = path.join(directory, "pnpm.cjs");
        writeFileSync(
            entryPath,
            "console.log(JSON.stringify(process.argv.slice(2)))",
        );
        const helperUrl = new URL("pnpm-process.mjs", import.meta.url).href;
        const output = execFileSync(
            process.execPath,
            [
                "--input-type=module",
                "-e",
                `import { runPnpmSync } from ${JSON.stringify(helperUrl)};
                 process.stdout.write(runPnpmSync(["a b", "--c"], { encoding: "utf8" }).stdout);`,
            ],
            {
                encoding: "utf8",
                env: { ...process.env, npm_execpath: entryPath },
            },
        );
        assert.deepEqual(JSON.parse(output), ["a b", "--c"]);
    } finally {
        rmSync(directory, { recursive: true, force: true });
    }
});
