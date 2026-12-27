/**
 * Tells a caller about a failure that does not reach them as a rejection. An
 * error the callback throws, or a promise it returns that rejects, is dropped,
 * so reporting cannot break the call.
 */
export function report<Event>(
    onError: ((event: Event) => void) | undefined,
    event: Event,
): void {
    // The callback runs at once, inside the executor.
    new Promise<unknown>((resolve) => {
        resolve(onError?.(event));
    }).catch(() => {
        // The failure being reported must stay harmless.
    });
}
