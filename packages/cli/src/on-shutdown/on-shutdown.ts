import { constants } from "node:os";
import { withTimeout } from "@sgx4u/async";
import { maximumDelay } from "../constants/maximum-delay.constant.js";
import { assertArgument } from "../utils/assert.util.js";
import type { OnShutdownArgumentsType } from "./on-shutdown.type.js";

/** Signals closer than this to the first one are the same request to end. */
const repeatWindow = 500;

/** One call of `onShutdown`, with its defaults filled in. */
type RegistrationType = Omit<OnShutdownArgumentsType, "signals"> & {
    signals: ReadonlySet<NodeJS.Signals>;
    timeout: number;
};

/**
 * What every loaded copy of the package shares, such as the CommonJS build
 * beside the ESM one, so that no copy exits while another still cleans up.
 */
type ShutdownStateType = {
    registrations: Set<RegistrationType>;
    /** How many registrations listen for each signal. */
    listenerCounts: Map<NodeJS.Signals, number>;
    /** When the shutdown began. */
    startedAt?: number;
    /** The one listener, which the first copy gives. */
    listener: (signal: NodeJS.Signals) => void;
};

/** Where the shared state is kept on `globalThis`. */
const stateKey: unique symbol = /* @__PURE__ */ Symbol.for(
    "@sgx4u/cli.onShutdown",
);

/**
 * Runs a cleanup when the system asks the program to end, then exits, also
 * when the cleanup hangs.
 *
 * Call it in the entry file of a server, a worker or a bot: stop taking work,
 * finish what runs, then close connections and logs. Listening takes away
 * Node's own exit on these signals, and does not keep the program running: a
 * program with nothing left to do still ends, without running the cleanup.
 *
 * Every call adds one cleanup, also a call through another loaded copy of the
 * package, such as the CommonJS build beside the ESM one. The first signal
 * starts all of them at the same time, and the program exits with
 * `process.exit` once each has ended or run out of its time. The exit code is
 * 0 when all of them ended well, and 1 when one threw, rejected or ran out of time. A signal that arrives 500
 * milliseconds or more after the first one forces the exit at once, with 128
 * plus the number of the signal, such as 130 for `SIGINT`. A sooner one is
 * ignored, because one Ctrl+C can arrive twice, such as through `npm`.
 *
 * Errors that nothing catches do not run the cleanup, and neither does a call
 * of `process.exit`.
 *
 * Await in `run` every command that has to finish: the exit treats one that
 * still runs as `runCommand` says for `process.exit`.
 *
 * On Windows a `SIGTERM` or `SIGINT` sent by another process ends the program
 * without calling anything. Ctrl+C in its console gives `SIGINT`, Ctrl+Break
 * gives `SIGBREAK`, which is heard only when `signals` lists it, and closing
 * the console gives `SIGHUP`, after which Windows ends the program in about 10
 * seconds, whatever `timeout` says.
 *
 * @returns A function that takes this cleanup away. The listeners of a signal
 * are removed with the last cleanup that asked for it. It does nothing once
 * the shutdown has started, and a call of `onShutdown` made then adds nothing.
 * @throws `RangeError` when `timeout` is out of range, or `signals` holds
 * `SIGKILL` or `SIGSTOP`.
 * @example
 * const server = createServer(handle).listen(3000);
 *
 * onShutdown({
 *     run: async () => {
 *         // Kubernetes may still send requests just after SIGTERM.
 *         await new Promise((resolve) => setTimeout(resolve, 5000));
 *         await new Promise((resolve) => server.close(resolve));
 *         await database.end();
 *     },
 *     timeout: 25_000,
 * });
 */
export function onShutdown({
    run,
    signals = ["SIGINT", "SIGTERM", "SIGHUP"],
    timeout = 10_000,
    onError,
}: OnShutdownArgumentsType): () => void {
    assertArgument({
        isValid: timeout > 0 && timeout <= maximumDelay,
        functionName: "onShutdown",
        argument: "timeout",
        requirement: `above 0 and at most ${maximumDelay}`,
        value: timeout,
    });
    const unheard = signals.find(
        (signal) => signal === "SIGKILL" || signal === "SIGSTOP",
    );
    assertArgument({
        isValid: unheard === undefined,
        functionName: "onShutdown",
        argument: "signals",
        requirement: "without SIGKILL and SIGSTOP",
        value: unheard,
    });
    const state = readState();
    if (state.startedAt !== undefined) return () => undefined;
    const registration: RegistrationType = {
        run,
        signals: new Set(signals),
        timeout,
        ...(onError === undefined ? {} : { onError }),
    };
    state.registrations.add(registration);
    for (const signal of registration.signals) listen(state, signal);

    return () => {
        if (
            state.startedAt !== undefined ||
            !state.registrations.delete(registration)
        ) {
            return;
        }

        for (const signal of registration.signals) unlisten(state, signal);
    };
}

/** Gives the shared state, and makes it at the first call. */
function readState(): ShutdownStateType {
    const scope = globalThis as { [stateKey]?: ShutdownStateType };

    return (scope[stateKey] ??= {
        registrations: new Set(),
        listenerCounts: new Map(),
        listener: handleSignal,
    });
}

/** Counts one more cleanup for a signal, and listens for it at the first. */
function listen(
    { listenerCounts, listener }: ShutdownStateType,
    signal: NodeJS.Signals,
): void {
    const count = listenerCounts.get(signal) ?? 0;
    if (count === 0) process.on(signal, listener);
    listenerCounts.set(signal, count + 1);
}

/** Counts one cleanup less for a signal, and stops listening at the last. */
function unlisten(
    { listenerCounts, listener }: ShutdownStateType,
    signal: NodeJS.Signals,
): void {
    const count = (listenerCounts.get(signal) as number) - 1;
    if (count === 0) process.removeListener(signal, listener);
    listenerCounts.set(signal, count);
}

/** Starts the shutdown, or forces the exit when it runs already. */
function handleSignal(signal: NodeJS.Signals): void {
    const state = readState();
    if (state.startedAt === undefined) {
        state.startedAt = performance.now();
        void shutDown(state, signal);
    } else if (performance.now() - state.startedAt >= repeatWindow) {
        process.exit(128 + constants.signals[signal]);
    }
}

/** Runs every cleanup at the same time, then exits. */
async function shutDown(
    { registrations }: ShutdownStateType,
    reason: NodeJS.Signals,
): Promise<void> {
    const endedWell = await Promise.all(
        Array.from(registrations, (registration) =>
            runCleanup(registration, reason),
        ),
    );
    process.exit(endedWell.every(Boolean) ? 0 : 1);
}

/** Runs one cleanup within its time, and says whether it ended well. */
async function runCleanup(
    { run, timeout, onError = console.error }: RegistrationType,
    reason: NodeJS.Signals,
): Promise<boolean> {
    try {
        await withTimeout({
            run: async (signal) => run({ reason, signal }),
            timeout,
        });
        return true;
    } catch (error) {
        // The other cleanups still have to end when the report fails.
        const reportFailed = (reportError: unknown): void =>
            console.error(error, reportError);
        try {
            // An `async` reporter fits the type, and its rejection would
            // end the program at once.
            void Promise.resolve(onError(error)).catch(reportFailed);
        } catch (reportError) {
            reportFailed(reportError);
        }

        return false;
    }
}
