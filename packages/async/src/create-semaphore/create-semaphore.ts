import { addAbortListener } from "../utils/abort-listener.util.js";
import { assertCount } from "../utils/assert.util.js";
import { createLine } from "../utils/line.util.js";
import type {
    CreateSemaphoreArgumentsType,
    SemaphoreType,
} from "./create-semaphore.type.js";

/** A caller in the line. */
type WaitingCallerType = {
    take: () => void;
    signal: AbortSignal | undefined;
};

/**
 * Returns a lock that a fixed number of holders can have at the same time.
 *
 * Use it for a shared resource with a few places, such as five database
 * connections used from different parts of an app. Callers get a permit in the
 * order they asked. It works inside one process only.
 *
 * @throws {@link RangeError} When `permits` is not a positive integer or `Infinity`.
 * @throws As a rejection of `runExclusive` or `acquire`, the reason of `signal` or, from `runExclusive`, the error of `run`.
 * @example
 * const connections = createSemaphore({ permits: 5 });
 * await connections.runExclusive({ run: async () => "row" }) // "row"
 * @see {@link createMutex} Allows one holder.
 * @see {@link createLimiter} Queues whole tasks, and can also limit how many start in an interval.
 */
export function createSemaphore({
    permits,
}: CreateSemaphoreArgumentsType): SemaphoreType {
    assertCount({
        functionName: "createSemaphore",
        name: "permits",
        value: permits,
    });

    let available = permits;
    const waiting = createLine<WaitingCallerType>();

    /** Builds the function that gives one permit back, once. */
    function createRelease(): () => void {
        let isReleased = false;

        return () => {
            if (isReleased) return;

            isReleased = true;
            available += 1;
            let next: WaitingCallerType | undefined;
            while ((next = waiting.first())) {
                waiting.delete(next);
                // Its own listener, still to be called, rejects an aborted caller.
                if (next.signal?.aborted) continue;

                next.take();
                return;
            }
        };
    }

    /** Waits for a permit and resolves with the function that gives it back. */
    const acquire: SemaphoreType["acquire"] = ({ signal } = {}) =>
        new Promise((resolve, reject) => {
            if (signal?.aborted) {
                reject(signal.reason);
                return;
            }

            let stopListening: (() => void) | undefined;
            /** Hands the caller one permit. */
            const take = (): void => {
                stopListening?.();
                available -= 1;
                resolve(createRelease());
            };
            const caller: WaitingCallerType = { take, signal };
            /** Takes an aborted caller out of the line. */
            const leave = (): void => {
                waiting.delete(caller);
                reject(signal?.reason);
            };
            if (available > 0) {
                take();
                return;
            }

            waiting.add(caller);
            if (signal) stopListening = addAbortListener(signal, leave);
        });

    return {
        acquire,
        async runExclusive({ run, signal }) {
            const release = await acquire({ signal });
            try {
                return await run();
            } finally {
                release();
            }
        },
        isLocked: () => available === 0,
    };
}
