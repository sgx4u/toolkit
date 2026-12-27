/** What to watch and when to stop waiting. */
type WaitForValueArgumentsType<Value> = {
    read: () => Value;
    subscribe: (listener: (value: Value) => void) => () => void;
    predicate: (value: Value) => boolean;
    signal: AbortSignal | undefined;
};

/**
 * Resolves with the first value that passes `predicate`, the current one
 * included. It rejects with the abort reason, or with what `predicate` throws,
 * and leaves no listener behind.
 */
export function waitForValue<Value>({
    read,
    subscribe,
    predicate,
    signal,
}: WaitForValueArgumentsType<Value>): Promise<Value> {
    return new Promise((resolve, reject) => {
        signal?.throwIfAborted();
        /** Removes the listener and lets go of `signal`. */
        const stop = (): void => {
            unsubscribe();
            signal?.removeEventListener("abort", handleAbort);
        };
        /** Rejects the wait with the reason of `signal`. */
        const handleAbort = (): void => {
            stop();
            reject(signal?.reason);
        };
        /** Ends the wait when the value passes, or when asking fails. */
        const check = (getValue: () => Value): void => {
            try {
                const value = getValue();
                if (!predicate(value)) return;
                stop();
                resolve(value);
            } catch (error) {
                stop();
                reject(error);
            }
        };

        const unsubscribe = subscribe((value) => check(() => value));
        signal?.addEventListener("abort", handleAbort, { once: true });
        check(read);
    });
}
