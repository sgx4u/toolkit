import { createSemaphore } from "../create-semaphore/create-semaphore.js";
import type { SemaphoreType } from "../create-semaphore/create-semaphore.type.js";

/**
 * Returns a lock that one holder can have at a time.
 *
 * Use it when a read and a later write must not mix with another call, such as
 * refreshing an access token or updating a file. Callers get the lock in the
 * order they asked. It works inside one process only, and it does not know its
 * holder, so asking for it again inside `run` waits forever.
 *
 * @throws As a rejection of `runExclusive` or `acquire`, the reason of `signal` or, from `runExclusive`, the error of `run`.
 * @example
 * const tokenLock = createMutex();
 * await tokenLock.runExclusive({ run: async () => "token" }) // "token"
 * @see {@link createKeyedMutex} Locks each key on its own.
 * @see {@link createSemaphore} Allows several holders.
 */
export function createMutex(): SemaphoreType {
    return createSemaphore({ permits: 1 });
}
