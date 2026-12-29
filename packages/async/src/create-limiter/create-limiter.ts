import { addAbortListener } from "../utils/abort-listener.util.js";
import { assertCount, assertPositive } from "../utils/assert.util.js";
import { toDelay } from "../utils/delay.util.js";
import { createLine } from "../utils/line.util.js";
import {
    dropOldUsage,
    fitsLimit,
    getTimeUntilFree,
} from "../utils/usage.util.js";
import type { UsageType } from "../utils/usage.util.js";
import type {
    CreateLimiterArgumentsType,
    LimiterArgumentsType,
    LimiterType,
} from "./create-limiter.type.js";

/** A task in the line. */
type WaitingTaskType = {
    cost: number;
    signal: AbortSignal | undefined;
    start: () => void;
};

/**
 * Returns a queue that limits how many tasks run at once and how often one
 * starts.
 *
 * Call the returned function with `{ run }` for each task. Tasks start in the
 * order they were added, at most `concurrency` at a time and at most `limit`
 * within any `interval` milliseconds. Give a task a `cost` when the limit
 * counts something else than tasks, such as tokens or recipients. A task that
 * does not fit yet holds back the ones after it, so a large one is not
 * overtaken for ever. A cost is spent when the task starts, also when it fails.
 * The promise of a task settles as its `run` does. `run` is first called after
 * the code that queued the task has ended. An abort of its `signal` removes a
 * task that still waits; a task that already started is not stopped.
 *
 * @returns The function that queues a task.
 * @throws {@link RangeError} When `concurrency` or `limit` is not a positive integer or `Infinity`, or when `interval` is not above 0.
 * @throws As a rejection of a task, the error of its `run`, the reason of its `signal`, or a {@link RangeError} when its `cost` is above `limit`.
 * @example
 * const limiter = createLimiter({ concurrency: 2 });
 * await Promise.all([1, 2, 3].map((id) => limiter({ run: async () => id })))
 * // [1, 2, 3]
 * @example
 * // At most 200,000 tokens a minute.
 * const limiter = createLimiter({ limit: 200_000, interval: 60_000 });
 * await limiter({ cost: 1_200, run: async () => "summary" }) // "summary"
 * @see {@link createQueue} Has priorities, and can be paused, cleared and waited for.
 * @see {@link createRateLimiter} Answers at once whether a key is within a limit, and queues nothing.
 */
export function createLimiter({
    concurrency = Number.POSITIVE_INFINITY,
    limit = Number.POSITIVE_INFINITY,
    interval = 1000,
}: CreateLimiterArgumentsType = {}): LimiterType {
    assertCount({
        functionName: "createLimiter",
        name: "concurrency",
        value: concurrency,
    });
    assertCount({ functionName: "createLimiter", name: "limit", value: limit });
    assertPositive({
        functionName: "createLimiter",
        name: "interval",
        value: interval,
    });

    const waiting = createLine<WaitingTaskType>();
    const usage: UsageType = { entries: [], goneCount: 0, used: 0 };
    let active = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    /** Starts every waiting task the limits allow, or sets a wake-up timer. */
    function pump(): void {
        clearTimeout(timer);
        const windowStart = performance.now() - interval;
        dropOldUsage(usage, windowStart);

        let task: WaitingTaskType | undefined;
        while ((task = waiting.first())) {
            if (active >= concurrency) return;
            if (!fitsLimit({ used: usage.used, cost: task.cost, limit })) {
                // A wait longer than a timer takes ends early, and starts again.
                timer = setTimeout(
                    pump,
                    toDelay(
                        getTimeUntilFree({
                            usage,
                            cost: task.cost,
                            limit,
                            windowStart,
                        }),
                    ),
                );
                return;
            }

            waiting.delete(task);
            // Its own listener, still to be called, rejects an aborted task.
            if (task.signal?.aborted) continue;

            if (task.cost > 0 && limit !== Number.POSITIVE_INFINITY) {
                // Read for each task, because those before it take time.
                usage.entries.push({
                    time: performance.now(),
                    cost: task.cost,
                });
                usage.used += task.cost;
            }

            active += 1;
            task.start();
        }
    }

    /**
     * Pumps once the code that runs now has ended. So `run` cannot reenter
     * `pump`, and a task that is let through starts at once: a delay between
     * the two would put more than `limit` starts in one interval.
     */
    function schedulePump(): void {
        void Promise.resolve().then(pump);
    }

    return function limiter<Value>({
        run,
        cost = 1,
        signal,
    }: LimiterArgumentsType<Value>): Promise<Value> {
        return new Promise<Value>((resolve, reject) => {
            if (signal?.aborted) {
                reject(signal.reason);
                return;
            }

            const amount = cost > 0 ? cost : 0;
            // It could never start, and would hold back every later task.
            if (!fitsLimit({ used: 0, cost: amount, limit })) {
                reject(
                    new RangeError(
                        `createLimiter: cost must be at most the limit of ${limit}, received ${cost}`,
                    ),
                );
                return;
            }

            let stopListening: (() => void) | undefined;
            const task: WaitingTaskType = {
                cost: amount,
                signal,
                start: () => {
                    stopListening?.();
                    // The executor turns a throw of `run` into a rejection.
                    const result = new Promise<Value>((settle) => {
                        settle(run());
                    });
                    resolve(
                        result.finally(() => {
                            active -= 1;
                            pump();
                        }),
                    );
                },
            };
            if (signal) stopListening = addAbortListener(signal, drop);
            waiting.add(task);
            schedulePump();

            /** Takes the task out of the line and rejects it. */
            function drop(): void {
                waiting.delete(task);
                reject(signal?.reason);
                schedulePump();
            }
        });
    };
}
