import { wait } from "../utils/wait.util.js";
import type { SleepArgumentsType } from "./sleep.type.js";

/**
 * Waits a number of milliseconds.
 *
 * `sleep(duration)` is the same as `sleep({ duration })`. An abort of `signal`
 * ends the wait early and clears the timer. A negative or `NaN` duration is
 * `0`, and `Infinity` waits until `signal` aborts.
 *
 * @throws As a rejection, the reason of `signal`.
 * @example
 * await sleep(200)
 * await sleep({ duration: 200, signal: AbortSignal.timeout(50) }) // rejects after 50 ms
 * @see {@link poll} Waits until something is true.
 */
export function sleep(duration: number): Promise<void>;
export function sleep(sleepArguments: SleepArgumentsType): Promise<void>;
export function sleep(input: number | SleepArgumentsType): Promise<void> {
    const { duration, signal }: SleepArgumentsType =
        typeof input === "number" ? { duration: input } : input;

    return wait(duration, signal);
}
