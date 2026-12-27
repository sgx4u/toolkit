import { runUntilAbort } from "../utils/abort.util.js";
import type { RaceWithSignalArgumentsType } from "./race-with-signal.type.js";

/**
 * Waits for a promise, but gives up as soon as a signal aborts.
 *
 * Use it for work that takes no `signal` itself. The work is not stopped and a
 * late failure of it is ignored; only the wait ends. The listener is removed
 * when the call settles.
 *
 * @throws As a rejection, the reason of `signal` or the error of `promise`.
 * @example
 * await raceWithSignal({ promise: Promise.resolve(1), signal: AbortSignal.timeout(100) }) // 1
 * @see {@link withTimeout} Gives the work a signal and a time limit.
 */
export function raceWithSignal<Value>({
    promise,
    signal,
}: RaceWithSignalArgumentsType<Value>): Promise<Value> {
    // An abort that came first must not leave a failure of `promise` unhandled.
    promise.catch(() => undefined);

    return runUntilAbort(() => promise, signal);
}
