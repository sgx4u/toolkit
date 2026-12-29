import { StringDecoder } from "node:string_decoder";
import { mergeAsyncIterables } from "@sgx4u/async";
import { iterateLines } from "@sgx4u/string";
import { CommandError } from "../command-error/command-error.js";
import type { CommandResultType } from "../run-command/run-command.type.js";
import { assertArgument } from "../utils/assert.util.js";
import { startCommand } from "../utils/start-command.util.js";
import type { CommandStreamType } from "../utils/start-command.util.js";
import type {
    CommandLineType,
    StreamCommandLinesArgumentsType,
} from "./stream-command-lines.type.js";

/**
 * Runs a program without a shell and gives the lines it writes while it runs.
 *
 * The program starts on the first read. It is found, started and stopped as
 * `runCommand` does it. Lines of one pipe keep their order; between `stdout`
 * and `stderr` there is none. A line ends at `\n`, `\r\n` or `\r`, so a
 * progress bar that rewrites its line gives one line for each rewrite. The
 * text is read as UTF-8, and a last line without a break is given too. A
 * reader that is slow makes the program wait; the 1 second that an open pipe
 * is waited for counts only while the reader waits for a line.
 *
 * After the last line, a command that did not succeed throws a `CommandError`,
 * also when it never started, and so does one whose output is incomplete.
 * `result.stdout` and `result.stderr` of the error keep at most
 * `maximumOutputSize` bytes each. An abort after the program has ended changes
 * nothing, and the lines that are left are given.
 *
 * Leaving the loop early stops the program and everything it started before
 * the loop returns.
 *
 * @throws As a rejection of the loop: `CommandError` for a failed command;
 * `Error` for a line longer than `maximumLineLength`, which is never given
 * cut; `RangeError` when a limit is out of range or a name in `environment`
 * holds `=`; and the error of the system for a failure that has no `reason`.
 * @example
 * for await (const line of streamCommandLines({ command: process.execPath, arguments: ["-e", "console.log('a\\nb')"] })) {
 *     console.log(line); // { source: "stdout", text: "a" }, then { source: "stdout", text: "b" }
 * }
 *
 * for await (const line of streamCommandLines({ command: process.execPath, arguments: ["-e", "process.exit(3)"] })) {
 * }
 * // throws CommandError; error.result.exitCode is 3
 * @see {@link runCommand} Gives all the output when the program has ended.
 * @see {@link CommandError} The error of a failed command.
 */
export async function* streamCommandLines(
    options: StreamCommandLinesArgumentsType,
): AsyncGenerator<CommandLineType, void, undefined> {
    const { maximumLineLength = 1_000_000 } = options;
    assertArgument({
        isValid: Number.isInteger(maximumLineLength) && maximumLineLength > 0,
        functionName: "streamCommandLines",
        argument: "maximumLineLength",
        requirement: "a positive integer",
        value: maximumLineLength,
    });
    const session = await startCommand({
        options,
        outputMode: "text",
        functionName: "streamCommandLines",
    });
    const lines = mergeAsyncIterables(
        session.streams.map((pipe) => readLines(pipe, maximumLineLength)),
    );
    try {
        for (;;) {
            session.setReaderWaiting(true);
            const step = await lines.next();
            if (step.done === true) break;
            session.setReaderWaiting(false);
            yield step.value;
        }

        const result = (await session.finish()) as CommandResultType;
        if (result.success && result.isOutputComplete) return;
        throw new CommandError({
            result,
            ...(result.success
                ? {
                      message: `Command output is incomplete: ${options.command}`,
                  }
                : {}),
            ...(!result.success && result.reason === "aborted"
                ? { cause: options.signal?.reason }
                : {}),
        });
    } finally {
        // The pipes close first, so that a read that waits for them ends.
        await session.dispose();
        await lines.return();
    }
}

/** Gives the lines of one pipe, marked with its name. */
async function* readLines(
    pipe: CommandStreamType,
    maximumLineLength: number,
): AsyncGenerator<CommandLineType, void, undefined> {
    const chunks = limitLineLength(readText(pipe), maximumLineLength);
    for await (const text of iterateLines(chunks)) {
        yield { source: pipe.source, text };
    }
}

/** Decodes a pipe as UTF-8 and keeps its bytes for the result. */
async function* readText({
    stream,
    capture,
}: CommandStreamType): AsyncGenerator<string, void, undefined> {
    const decoder = new StringDecoder("utf8");
    try {
        for await (const chunk of stream) {
            capture(chunk as Buffer);
            yield decoder.write(chunk as Buffer);
        }
    } catch {
        // The pipe was closed before its end; the result says so.
    }

    yield decoder.end();
}

/**
 * Passes text on until a line grows past `limit`, then throws. The lines
 * before that one are passed on first.
 */
async function* limitLineLength(
    chunks: AsyncIterable<string>,
    limit: number,
): AsyncGenerator<string, void, undefined> {
    let length = 0;
    for await (const chunk of chunks) {
        let lineStart = 0;
        const breaks = /[\r\n]/g;
        for (;;) {
            const found = breaks.exec(chunk);
            const end = found === null ? chunk.length : found.index;
            length += end - lineStart;
            if (length > limit) {
                yield chunk.slice(0, lineStart);
                throw new Error(
                    `streamCommandLines: a line is longer than maximumLineLength, ${limit}`,
                );
            }
            if (found === null) break;
            length = 0;
            lineStart = end + 1;
        }

        yield chunk;
    }
}
