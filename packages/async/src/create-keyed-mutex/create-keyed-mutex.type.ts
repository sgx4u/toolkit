import type { RunExclusiveArgumentsType } from "../create-semaphore/create-semaphore.type.js";

/** The work to run while a key is locked. */
export type RunKeyedArgumentsType<Key, Value> =
    RunExclusiveArgumentsType<Value> & {
        /** What to lock. Keys compare as in a `Map`. */
        key: Key;
    };

/** A set of locks, one for each key in use. */
export type KeyedMutexType<Key> = {
    /** Waits for the lock of `key`, runs the work and unlocks the key, also when the work fails. */
    runExclusive: <Value>(
        runArguments: RunKeyedArgumentsType<Key, Value>,
    ) => Promise<Value>;
    /** Whether work for `key` is running. */
    isLocked: (key: Key) => boolean;
};
