type ListenersType = { listeners: Set<() => void>; dispatch: () => void };

const listenersBySignal = new WeakMap<AbortSignal, ListenersType>();

/**
 * Calls `listener` when `signal`, not yet aborted, aborts. Returns a function
 * that removes it. A listener must not throw.
 *
 * All listeners of a signal share one of the platform, which checks each new
 * one against all the others: 20,000 calls that wait on one signal would spend
 * half a second on that, and twice as many four times as long.
 */
export function addAbortListener(
    signal: AbortSignal,
    listener: () => void,
): () => void {
    const entry = listenersBySignal.get(signal) ?? listen(signal);
    entry.listeners.add(listener);

    return () => {
        if (!entry.listeners.delete(listener) || entry.listeners.size > 0) {
            return;
        }

        signal.removeEventListener("abort", entry.dispatch);
        listenersBySignal.delete(signal);
    };
}

/** Adds the one listener of the platform that calls all others, in order. */
function listen(signal: AbortSignal): ListenersType {
    const listeners = new Set<() => void>();
    /** Calls every listener that is left. */
    const dispatch = (): void => {
        listenersBySignal.delete(signal);
        for (const listener of listeners) listener();
    };
    signal.addEventListener("abort", dispatch, { once: true });
    const entry = { listeners, dispatch };
    listenersBySignal.set(signal, entry);

    return entry;
}
