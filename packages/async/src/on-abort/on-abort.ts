import type { OnAbortArgumentsType } from "./on-abort.type.js";

/**
 * Calls a listener when a signal aborts, also when it already has.
 *
 * `addEventListener` alone stays silent for a signal that aborted earlier,
 * which leaves the work running. The listener is called at most once: at once
 * when the signal has aborted, else on the abort. Call the returned function
 * when the work is done, so that a signal that lives long does not collect
 * listeners.
 *
 * @returns A function that removes the listener. Calling it again does nothing.
 * @throws What `listener` throws, when the signal has aborted already.
 * @example
 * const controller = new AbortController();
 * const stopListening = onAbort({
 *     signal: controller.signal,
 *     listener: (reason) => console.log(reason),
 * });
 * controller.abort("stopped"); // logs "stopped"
 * stopListening();
 * @see {@link raceWithSignal} Ends a wait on an abort.
 */
export function onAbort({
    signal,
    listener,
}: OnAbortArgumentsType): () => void {
    if (signal === undefined) return () => undefined;
    if (signal.aborted) {
        listener(signal.reason);
        return () => undefined;
    }

    /** Hands the listener the abort reason. */
    const handleAbort = (): void => listener(signal.reason);
    signal.addEventListener("abort", handleAbort, { once: true });

    return () => signal.removeEventListener("abort", handleAbort);
}
