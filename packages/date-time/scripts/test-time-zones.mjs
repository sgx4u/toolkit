/* global process */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The root helper decides how to start pnpm, including on Windows where
// `pnpm` on PATH is a `pnpm.cmd` shim. It is run as a child process, not
// imported, because `turbo boundaries` rejects an import out of the package.
const pnpmHelper = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../../scripts/pnpm-process.mjs",
);

const timeZones = [
    "UTC",
    "Asia/Kolkata",
    "America/New_York",
    "Europe/London",
    "America/Santiago",
    "Australia/Lord_Howe",
    "Pacific/Chatham",
];

for (const timeZone of timeZones) {
    process.stdout.write(`\n${timeZone}\n`);
    const result = spawnSync(
        process.execPath,
        [pnpmHelper, "exec", "vitest", "run"],
        {
            env: { ...process.env, TZ: timeZone },
            stdio: "inherit",
        },
    );
    if (result.status !== 0) {
        process.exit(result.status ?? 1);
    }
}
