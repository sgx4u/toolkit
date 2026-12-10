#!/usr/bin/env node
import process from "node:process";
import { runCli } from "../run-cli/run-cli.js";

/**
 * Runs `codemap` with this process's arguments and streams, and sets the exit code.
 *
 * The `codemap` bin calls this on load. It sets `process.exitCode` instead of
 * calling `process.exit`, so pending output is written before Node exits.
 *
 * @returns Resolves once the command has finished.
 */
export async function runBin(): Promise<void> {
    process.exitCode = await runCli({
        argv: process.argv.slice(2),
        stdout: process.stdout,
        stderr: process.stderr,
        cwd: process.cwd(),
    });
}

void runBin();
