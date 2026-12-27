import { createMutex } from "../create-mutex/create-mutex.js";
import type { SemaphoreType } from "../create-semaphore/create-semaphore.type.js";
import type { KeyedMutexType } from "./create-keyed-mutex.type.js";

/**
 * Returns a lock for each key, so that work for one key runs one at a time and
 * work for different keys runs side by side.
 *
 * Use it for one balance update per user or one write per file. Calls for a
 * key run in the order they came. A key takes memory only while work for it
 * runs or waits. It works inside one process only.
 *
 * @throws As a rejection of `runExclusive`, the reason of `signal` or the error of `run`.
 * @example
 * const accounts = createKeyedMutex<string>();
 * await accounts.runExclusive({ key: "ann", run: async () => 10 }) // 10
 * @see {@link createMutex} One lock for everything.
 */
export function createKeyedMutex<Key = string>(): KeyedMutexType<Key> {
    const locks = new Map<Key, { mutex: SemaphoreType; users: number }>();

    return {
        async runExclusive({ key, ...work }) {
            const lock = locks.get(key) ?? { mutex: createMutex(), users: 0 };
            locks.set(key, lock);
            lock.users += 1;
            try {
                return await lock.mutex.runExclusive(work);
            } finally {
                lock.users -= 1;
                if (lock.users === 0) locks.delete(key);
            }
        },
        isLocked: (key) => locks.get(key)?.mutex.isLocked() ?? false,
    };
}
