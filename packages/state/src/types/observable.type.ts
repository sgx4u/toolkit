/** Is told that a value changed. It may be an async function. */
export type ValueListenerType<Value> = (
    value: Value,
    previousValue: Value,
) => unknown;

/** A value that can be read, watched and waited for. */
export type ReadableValueType<Value> = {
    /** Returns the current value. */
    get: () => Value;
    /** Calls `listener` after each change, and returns a function that stops it. */
    subscribe: (listener: ValueListenerType<Value>) => () => void;
    /**
     * Resolves with the first value that passes `predicate`, which may be the
     * current one. It rejects with the reason of `signal` when that aborts.
     */
    waitFor: (
        predicate: (value: Value) => boolean,
        signal?: AbortSignal,
    ) => Promise<Value>;
};
