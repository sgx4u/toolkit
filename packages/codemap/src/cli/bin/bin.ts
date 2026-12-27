#!/usr/bin/env node
import process from "node:process";
import { runCli } from "../run-cli/run-cli.js";

/** Runs `codemap` with this process's arguments and streams, and sets the exit code. */
export async function runBin(): Promise<void> {
    ignoreClosedPipe(process.stdout);
    ignoreClosedPipe(process.stderr);
    process.exitCode = await runCli({
        argv: process.argv.slice(2),
        stdout: process.stdout,
        stderr: process.stderr,
        cwd: process.cwd(),
        env: process.env,
    });
}

/**
 * Lets the command finish quietly when what reads its output stops reading, as
 * `head` does, instead of ending with a stack trace.
 */
function ignoreClosedPipe(stream: NodeJS.WriteStream): void {
    stream.on("error", (error: NodeJS.ErrnoException) => {
        if (error.code !== "EPIPE") {
            throw error;
        }
    });
}

void runBin();
