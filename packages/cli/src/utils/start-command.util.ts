import { spawn } from "node:child_process";
import type { ChildProcess, SpawnOptions } from "node:child_process";
import { closeSync, constants, openSync } from "node:fs";
import { access, open, stat } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";
import { onAbort } from "@sgx4u/async";
import type {
    CommandArgumentsType,
    CommandFailureReasonType,
    CommandResultType,
} from "../run-command/run-command.type.js";
import { maximumDelay } from "../constants/maximum-delay.constant.js";
import { assertArgument } from "./assert.util.js";
import { toBatchCommand } from "./batch-file.util.js";
import {
    assertEnvironmentNames,
    mergeEnvironment,
} from "./environment.util.js";
import { locateCommand } from "./locate-command.util.js";
import { createOutputBuffer } from "./output-buffer.util.js";
import type { OutputBufferType } from "./output-buffer.util.js";
import { stopProcessTree } from "./process-tree.util.js";

const maximumOutputLimit = 268_435_456;
/** How long a pipe may stay open after the program has ended. */
const openPipeWait = 1000;
/** How long a killed program may take to report its exit. */
const killWait = 1000;
/** The longest folder, and `.exe` path, Windows starts a program with. */
const maximumWindowsDirectoryLength = 258;
const maximumWindowsProgramLength = 259;

/** One output pipe of a running program. */
export type CommandStreamType = {
    source: "stdout" | "stderr";
    stream: Readable;
    /** Keeps a chunk for the result. */
    capture: (chunk: Buffer) => void;
};

/** A started command, or one that could not start. */
export type CommandSessionType = {
    /** The pipes to read. Empty when nothing started or output is inherited. */
    streams: CommandStreamType[];
    /** Says whether the caller is waiting for output; the open-pipe wait counts only then. */
    setReaderWaiting: (isWaiting: boolean) => void;
    /** Resolves with the result when the program and its pipes are done. */
    finish: () => Promise<CommandResultType<string | Uint8Array>>;
    /** Stops the program and everything it started, when it still runs, and closes the pipes. */
    dispose: () => Promise<void>;
};

/** The options of a session. */
type StartCommandArgumentsType = {
    options: CommandArgumentsType;
    outputMode: "text" | "bytes" | "inherit";
    /** The public function named in a `RangeError`. */
    functionName: string;
};

/** How a child ended. */
type ExitType = { code: number | null; signal: NodeJS.Signals | null };

/** A failure and its message. */
type StartFailureType = {
    reason: CommandFailureReasonType;
    message: string;
};

/** What `spawn` is called with. */
type SpawnPlanType = {
    file: string;
    arguments: readonly string[];
    spawnOptions: SpawnOptions;
};

/** The two buffers of a session. */
type OutputsType = { stdout: OutputBufferType; stderr: OutputBufferType };

/**
 * Checks the arguments, finds the program and starts it.
 *
 * @throws As a rejection, `RangeError` for a limit out of range or an
 * environment name with `=`, and a system error that has no reason.
 */
export async function startCommand({
    options,
    outputMode,
    functionName,
}: StartCommandArgumentsType): Promise<CommandSessionType> {
    assertLimits(options, functionName);
    assertEnvironmentNames(options, functionName);
    const limit = options.maximumOutputSize ?? 10_485_760;
    const outputs: OutputsType = {
        stdout: createOutputBuffer({ limit, keepsEnd: outputMode !== "bytes" }),
        stderr: createOutputBuffer({ limit, keepsEnd: true }),
    };
    const fail = (failure: StartFailureType): CommandSessionType =>
        createFailedSession(failure, outputs, outputMode);

    const plan = await planCommand(options, outputMode);
    if ("reason" in plan) return fail(plan);
    if (options.signal?.aborted === true) {
        return fail(describeFailure("aborted", options));
    }

    let child: ChildProcess;
    try {
        child = spawn(plan.file, plan.arguments, plan.spawnOptions);
    } catch (error) {
        return fail(await describeStartError(error, options, plan));
    }

    const session = createRunningSession(child, options, outputMode, outputs);
    const startError = await new Promise<unknown>((resolve) => {
        child.once("spawn", () => resolve(undefined));
        child.on("error", resolve);
    });
    if (startError === undefined) return session;
    await session.dispose();

    return fail(await describeStartError(startError, options, plan));
}

/** Throws a `RangeError` for a limit out of range. */
function assertLimits(
    options: CommandArgumentsType,
    functionName: string,
): void {
    const { timeout, killGracePeriod, maximumOutputSize } = options;
    assertArgument({
        isValid:
            timeout === undefined || (timeout > 0 && timeout <= maximumDelay),
        functionName,
        argument: "timeout",
        requirement: `above 0 and at most ${maximumDelay}`,
        value: timeout,
    });
    assertArgument({
        isValid:
            killGracePeriod === undefined ||
            (killGracePeriod >= 0 && killGracePeriod <= maximumDelay),
        functionName,
        argument: "killGracePeriod",
        requirement: `from 0 to ${maximumDelay}`,
        value: killGracePeriod,
    });
    assertArgument({
        isValid:
            maximumOutputSize === undefined ||
            (Number.isInteger(maximumOutputSize) &&
                maximumOutputSize >= 1 &&
                maximumOutputSize <= maximumOutputLimit),
        functionName,
        argument: "maximumOutputSize",
        requirement: `an integer from 1 to ${maximumOutputLimit}`,
        value: maximumOutputSize,
    });
}

/** A session of a command that never ran. */
function createFailedSession(
    failure: StartFailureType,
    outputs: OutputsType,
    outputMode: string,
): CommandSessionType {
    return {
        streams: [],
        setReaderWaiting: () => undefined,
        finish: async () => ({
            success: false,
            ...failure,
            exitCode: undefined,
            signal: undefined,
            ...readOutputs(outputs, outputMode, true),
        }),
        dispose: async () => undefined,
    };
}

/** Turns the options into a call of `spawn`, or says why there is none. */
async function planCommand(
    options: CommandArgumentsType,
    outputMode: "text" | "bytes" | "inherit",
): Promise<SpawnPlanType | StartFailureType> {
    const { command, input } = options;
    const commandArguments = options.arguments ?? [];
    const texts = [
        command,
        options.directory ?? "",
        ...commandArguments,
        ...Object.entries(options.environment ?? {}).flatMap(
            ([name, value]) => [name, value ?? ""],
        ),
    ];
    if (texts.some((text) => text.includes("\0"))) {
        return {
            reason: "invalidArgument",
            message: `A NUL character cannot be given to a command: ${command}`,
        };
    }

    const directory = path.resolve(options.directory ?? process.cwd());
    const unusable = await checkDirectory(directory);
    if (unusable !== undefined) return unusable;
    const environment = mergeEnvironment(options);
    const located = await locateCommand({ command, directory, environment });
    if ("reason" in located) return describeFailure(located.reason, options);

    const inherits = outputMode === "inherit";
    // A command shares the console of this process, so that Ctrl+C reaches it.
    // Without one, Windows would open a window for the command.
    const hidesWindow = process.platform === "win32" && !hasConsole();
    const spawnOptions: SpawnOptions = {
        cwd: directory,
        env: environment,
        stdio: inherits
            ? "inherit"
            : [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
        windowsHide: !inherits && hidesWindow,
    };
    if (process.platform !== "win32") {
        return {
            file: located.path,
            arguments: commandArguments,
            spawnOptions: { ...spawnOptions, argv0: command },
        };
    }
    if (!/\.(?:bat|cmd)$/i.test(located.path)) {
        return {
            file: located.path,
            arguments: commandArguments,
            spawnOptions,
        };
    }

    const batch = toBatchCommand({
        file: located.path,
        arguments: commandArguments,
        directory,
    });
    if ("reason" in batch) return describeFailure(batch.reason, options);

    return {
        ...batch,
        spawnOptions: {
            ...spawnOptions,
            windowsHide: hidesWindow,
            windowsVerbatimArguments: true,
        },
    };
}

/** Says why a program cannot start in a folder, when it cannot. */
async function checkDirectory(
    directory: string,
): Promise<StartFailureType | undefined> {
    const notFound: StartFailureType = {
        reason: "directoryNotFound",
        message: `Directory not found: ${directory}`,
    };
    try {
        if (!(await stat(directory)).isDirectory()) return notFound;
        // Windows lets a program start in a folder it may not list.
        if (process.platform !== "win32") {
            await access(directory, constants.X_OK);
        }
    } catch (error) {
        const { code } = error as NodeJS.ErrnoException;
        if (code === "EACCES" || code === "EPERM") {
            return {
                reason: "invalidArgument",
                message: `No permission to enter the directory: ${directory}`,
            };
        }
        if (code === "ENAMETOOLONG") {
            return {
                reason: "invalidArgument",
                message: `The directory path is too long: ${directory}`,
            };
        }

        return notFound;
    }

    return undefined;
}

/**
 * Whether this Windows process has a console. A redirected stream does not say:
 * the console is still there, and can still send Ctrl+C.
 */
function hasConsole(): boolean {
    try {
        closeSync(openSync("\\\\.\\CONOUT$", "r+"));
        return true;
    } catch {
        return false;
    }
}

/** Writes the message of a failure, which names only the command. */
function describeFailure(
    reason: CommandFailureReasonType,
    { command, timeout }: CommandArgumentsType,
    exit?: ExitType,
): StartFailureType {
    const sentences: Record<CommandFailureReasonType, string> = {
        exitCode: `Command exited with code ${exit?.code}`,
        signal: `Command was ended by ${exit?.signal}`,
        timeout: `Command timed out after ${timeout} ms`,
        aborted: "Command was aborted",
        commandNotFound: "Command not found",
        notExecutable: "Command is not executable",
        directoryNotFound: "Directory not found",
        invalidArgument:
            "An argument, path or directory cannot be passed to the command",
        argumentsTooLong:
            "Arguments or environment are too long for the command",
    };

    return { reason, message: `${sentences[reason]}: ${command}` };
}

/** Turns an error of `spawn` into a failure, or throws it when it has no reason. */
async function describeStartError(
    error: unknown,
    options: CommandArgumentsType,
    plan: SpawnPlanType,
): Promise<StartFailureType> {
    const reasons: Record<string, CommandFailureReasonType> = {
        ENOENT: "commandNotFound",
        ENOTDIR: "commandNotFound",
        EACCES: "notExecutable",
        EPERM: "notExecutable",
        ENOEXEC: "notExecutable",
        EFTYPE: "notExecutable",
        E2BIG: "argumentsTooLong",
        ENAMETOOLONG: "argumentsTooLong",
        ERR_INVALID_ARG_VALUE: "invalidArgument",
    };
    const code = (error as NodeJS.ErrnoException).code ?? "";
    if (process.platform === "win32") {
        // Windows answers a path that is too long as if nothing were there.
        if (code === "ENOENT" && isTooLongForWindows(plan)) {
            return {
                reason: "invalidArgument",
                message: `The directory or program path is too long for Windows: ${options.command}`,
            };
        }
        // `UNKNOWN` also stands for other failures, so the file is read.
        if (code === "UNKNOWN" && !(await hasProgramHeader(plan.file))) {
            return describeFailure("notExecutable", options);
        }
    }

    const reason = reasons[code];
    if (reason === undefined) throw error;

    return describeFailure(reason, options);
}

/** Whether the folder or the program of a call is over the limit of Windows. */
function isTooLongForWindows({ file, spawnOptions }: SpawnPlanType): boolean {
    return (
        String(spawnOptions.cwd).length > maximumWindowsDirectoryLength ||
        file.length > maximumWindowsProgramLength
    );
}

/**
 * Whether a file starts as a Windows program does: `MZ`, and `PE` where the
 * header says. A file that cannot be read counts as one, so the error stays.
 */
async function hasProgramHeader(file: string): Promise<boolean> {
    const handle = await open(file).catch(() => undefined);
    if (handle === undefined) return true;
    try {
        const start = Buffer.alloc(64);
        await handle.read(start, 0, start.length, 0);
        if (start.toString("latin1", 0, 2) !== "MZ") return false;
        const signature = Buffer.alloc(4);
        await handle.read(signature, 0, 4, start.readUInt32LE(0x3c));
        return signature.toString("latin1") === "PE\0\0";
    } catch {
        return true;
    } finally {
        await handle.close();
    }
}

/** Watches a child: its limits, its end and its pipes. */
function createRunningSession(
    child: ChildProcess,
    options: CommandArgumentsType,
    outputMode: string,
    outputs: OutputsType,
): CommandSessionType {
    const { signal, timeout, killGracePeriod = 5000, input } = options;
    let cause: "timeout" | "aborted" | undefined;
    let exit: ExitType | undefined;
    let stopping: Promise<void> | undefined;
    let isStopping = false;
    let isClosed = false;
    let isWaiting = true;
    let isOutputComplete = true;
    let remainingWait = openPipeWait;
    let drainStartedAt = 0;
    let drainTimer: NodeJS.Timeout | undefined;
    let settle = (): void => undefined;
    const closed = new Promise<void>((resolve) => {
        settle = resolve;
    });
    let reportExit = (): void => undefined;
    const exited = new Promise<void>((resolve) => {
        reportExit = resolve;
    });

    const streams: CommandStreamType[] = [];
    for (const source of ["stdout", "stderr"] as const) {
        const stream = child[source];
        if (stream === null || stream === undefined) continue;
        stream.on("error", () => undefined);
        streams.push({
            source,
            stream,
            capture: (chunk) => outputs[source].add(chunk),
        });
    }

    // A program that does not read its input closes the pipe early.
    child.stdin?.on("error", () => undefined);
    child.stdin?.end(input);

    const timer =
        timeout === undefined
            ? undefined
            : setTimeout(() => interrupt("timeout"), timeout);
    const stopListening = onAbort({
        signal,
        listener: () => interrupt("aborted"),
    });

    child.once("exit", (code, exitSignal) => {
        exit = { code, signal: exitSignal };
        endWatching();
        reportExit();
        updateDrain();
    });
    child.once("close", () => {
        isClosed = true;
        updateDrain();
        settle();
    });

    /** Removes the time limit and the abort listener. */
    function endWatching(): void {
        clearTimeout(timer);
        stopListening();
    }

    /** Stops the program for its time limit or an abort. */
    function interrupt(reason: "timeout" | "aborted"): void {
        if (exit !== undefined || cause !== undefined) return;
        cause = reason;
        void stop();
    }

    /** Stops the tree once, while the program still runs. */
    function stop(): Promise<void> {
        // A child without an id never ran, and reports no exit.
        if (
            stopping !== undefined ||
            exit !== undefined ||
            child.pid === undefined
        ) {
            return stopping ?? Promise.resolve();
        }

        isStopping = true;
        stopping = killChild().finally(() => {
            isStopping = false;
            updateDrain();
        });

        return stopping;
    }

    /** Kills the tree, and gives up on a program that does not end. */
    async function killChild(): Promise<void> {
        // The kill below is what is left when the tree cannot be read.
        await stopProcessTree({
            processId: child.pid as number,
            gracePeriod: killGracePeriod,
        }).catch(() => undefined);
        if (exit !== undefined) return;
        child.kill("SIGKILL");
        let waiting: NodeJS.Timeout | undefined;
        await Promise.race([
            exited,
            new Promise<void>((resolve) => {
                waiting = setTimeout(resolve, killWait);
            }),
        ]);
        clearTimeout(waiting);
        if (exit !== undefined) return;
        child.unref();
        endWatching();
        cutOutput();
        settle();
    }

    /** Runs the open-pipe wait while it counts. */
    function updateDrain(): void {
        const counts =
            exit !== undefined && !isStopping && isWaiting && !isClosed;
        if (counts && drainTimer === undefined) {
            drainStartedAt = performance.now();
            drainTimer = setTimeout(
                // One turn of the event loop reads what is already there.
                () => setImmediate(cutOutput),
                Math.max(remainingWait, 0),
            );
        } else if (!counts && drainTimer !== undefined) {
            clearTimeout(drainTimer);
            drainTimer = undefined;
            remainingWait -= performance.now() - drainStartedAt;
        }
    }

    /** Stops reading the pipes that are still open. */
    function cutOutput(): void {
        for (const { stream } of streams) {
            if (stream.readableEnded || stream.destroyed) continue;
            isOutputComplete = false;
            stream.destroy();
        }

        child.stdin?.destroy();
    }

    return {
        streams,
        setReaderWaiting(value) {
            isWaiting = value;
            updateDrain();
        },
        async finish() {
            await closed;
            await stopping;
            const output = readOutputs(outputs, outputMode, isOutputComplete);
            const code = exit?.code ?? undefined;
            const endSignal = exit?.signal ?? undefined;
            const reason =
                cause ??
                (endSignal !== undefined
                    ? "signal"
                    : code === 0
                      ? undefined
                      : "exitCode");
            if (reason === undefined) {
                return { success: true, exitCode: 0, ...output };
            }

            return {
                success: false,
                ...describeFailure(reason, options, exit),
                exitCode: code,
                signal: endSignal,
                ...output,
            };
        },
        async dispose() {
            // A program that writes while it ends would wait for a reader
            // until it is forced.
            for (const { stream } of streams) {
                const discard = (): void => {
                    while (stream.read() !== null);
                };
                stream.on("readable", discard);
                discard();
            }

            await stop();
            endWatching();
            cutOutput();
        },
    };
}

/** Reads the kept output as the result holds it. */
function readOutputs(
    outputs: OutputsType,
    outputMode: string,
    isOutputComplete: boolean,
): {
    stdout: string | Uint8Array;
    stderr: string;
    isTruncated: boolean;
    isOutputComplete: boolean;
} {
    return {
        stdout:
            outputMode === "bytes"
                ? outputs.stdout.readBytes()
                : outputs.stdout.readText(),
        stderr: outputs.stderr.readText(),
        isTruncated:
            outputs.stdout.isTruncated() || outputs.stderr.isTruncated(),
        isOutputComplete,
    };
}
