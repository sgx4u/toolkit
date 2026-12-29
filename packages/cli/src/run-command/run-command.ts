import { startCommand } from "../utils/start-command.util.js";
import type {
    CommandArgumentsType,
    CommandResultType,
} from "./run-command.type.js";

/**
 * Runs a program without a shell and resolves with how it ended and what it
 * wrote.
 *
 * Each argument reaches the program as written: spaces, quotes, `*`, `$` and
 * `&` mean nothing. On Linux the system runs an executable script that has no
 * `#!` line with `/bin/sh`, and the arguments still arrive as written. A
 * command that is missing, fails, runs out of time or is aborted is a result
 * with `success: false` and a `reason`, not a rejection.
 * The `reason` is the first thing that went wrong: a program stopped for its
 * time limit gives `"timeout"` even if it then exits with 0. A program that
 * cannot be started is reported as such, also when `signal` has already
 * aborted.
 *
 * A program that cannot be started is a result too, with one of these
 * reasons:
 *
 * - `"commandNotFound"`: no file has that name or path, or it is a folder.
 *   On Linux and macOS also a script whose `#!` interpreter is missing.
 * - `"notExecutable"`: this user may not run the file or enter a folder of its
 *   path, or on Windows the file is not a program this computer can run. On
 *   Linux a file with the right to execute that the system cannot load, such
 *   as a program for another processor, is run with `/bin/sh` instead and
 *   gives its exit code.
 * - `"directoryNotFound"`: `directory` is missing or is a file.
 * - `"invalidArgument"`: this user may not enter `directory`, its path is too
 *   long for the system, or a text holds a NUL character. Windows takes a
 *   `directory` of at most 258 characters and a `.exe` or `.com` path of at
 *   most 259.
 * - `"argumentsTooLong"`: the arguments and environment are more than the
 *   system takes.
 *
 * `output` says what to do with what the program writes:
 *
 * - `"text"`, the default: `stdout` and `stderr` are read as UTF-8.
 * - `"bytes"`: `stdout` is a `Uint8Array`, `stderr` is text.
 * - `"inherit"`: the program uses the terminal of this process, and `stdout`
 *   and `stderr` are `""`. It takes no `input` and no `maximumOutputSize`.
 *
 * Text over `maximumOutputSize` keeps its first and last halves, cut between
 * characters and joined by `\n[... N bytes left out ...]\n`, which is not
 * counted in the limit. Bytes keep only the start. Both set `isTruncated`.
 *
 * The call resolves when the program has ended and its pipes are closed, or 1
 * second after it ended when something it started still holds a pipe; then
 * `isOutputComplete` is `false`. A time limit or an abort stops the program
 * and everything it started, and the call resolves after that. A program that
 * cannot be ended is left behind 1 second after the attempt.
 *
 * On Windows a `.cmd` or `.bat` file, such as `npm.cmd`, is run through
 * `cmd.exe` with every argument quoted. A line break in an argument, `%` or
 * `^` in the path of the batch file and a network `directory` give
 * `"invalidArgument"`, and a command line over 8191 characters gives
 * `"argumentsTooLong"`; a batch file that adds its own words to that line can
 * still make it too long, and then fails with its exit code. A batch file can
 * also read its arguments a second time: one that uses `%~1` outside quotes
 * lets `&` in them run another command, one that gives them to `call` expands
 * `%NAME%` in them and doubles `^`, and one that turns delayed expansion on
 * expands `!NAME!` in them and drops a lone `!`. Do not give such a file text
 * you do not trust.
 *
 * On Windows a command shares the console of this process, so Ctrl+C reaches
 * it as on Linux and macOS. From a process without a console, such as a
 * detached one, it starts with its window hidden. When Ctrl+C reaches a batch
 * file, `cmd.exe` writes `Terminate batch job (Y/N)?` to `stdout`, and with no
 * answer runs the rest of the file while this process still runs.
 *
 * A program that is stopped on Windows exits with code 1.
 *
 * This process does not end by itself while a command runs. When
 * `process.exit`, a crash or Ctrl+C ends it first:
 *
 * - On Windows, with or without a console, the command it started is ended
 *   too, even one that handles Ctrl+C. What that command started may keep
 *   running: of a batch file `cmd.exe` is ended, and the program it was
 *   running goes on. A Node command takes its own children with it.
 * - On Linux and macOS, `process.exit` and a crash leave the command running;
 *   its next write to a pipe of this process fails. Ctrl+C reaches it too,
 *   and a command that handles it can run on.
 *
 * @throws As a rejection, `RangeError` when `timeout`, `killGracePeriod` or
 * `maximumOutputSize` is out of range or a name in `environment` holds `=`,
 * and the error of the system for a failure that has no `reason`, such as
 * `EAGAIN`.
 * @example
 * await runCommand({ command: process.execPath, arguments: ["-p", "1 + 1"] });
 * // { success: true, exitCode: 0, stdout: "2\n", stderr: "", isTruncated: false, isOutputComplete: true }
 *
 * await runCommand({ command: "no-such-tool" });
 * // { success: false, reason: "commandNotFound", message: "Command not found: no-such-tool",
 * //   exitCode: undefined, signal: undefined, stdout: "", stderr: "", isTruncated: false, isOutputComplete: true }
 * @see {@link streamCommandLines} Gives the lines while the program runs.
 * @see {@link findCommand} Says which file would be started.
 */
export function runCommand(
    options: CommandArgumentsType & { output?: "text" },
): Promise<CommandResultType>;
export function runCommand(
    options: CommandArgumentsType & { output: "bytes" },
): Promise<CommandResultType<Uint8Array>>;
export function runCommand(
    options: Omit<CommandArgumentsType, "input" | "maximumOutputSize"> & {
        output: "inherit";
    },
): Promise<CommandResultType>;
export async function runCommand(
    options: CommandArgumentsType & { output?: "text" | "bytes" | "inherit" },
): Promise<CommandResultType | CommandResultType<Uint8Array>> {
    const session = await startCommand({
        options,
        outputMode: options.output ?? "text",
        functionName: "runCommand",
    });
    for (const { stream, capture } of session.streams) {
        stream.on("data", capture);
    }

    return session.finish() as Promise<
        CommandResultType | CommandResultType<Uint8Array>
    >;
}
