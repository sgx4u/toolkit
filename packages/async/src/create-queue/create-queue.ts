import { addAbortListener } from "../utils/abort-listener.util.js";
import { assertCount } from "../utils/assert.util.js";
import { abortError } from "../utils/error.util.js";
import type {
    CreateQueueArgumentsType,
    QueueType,
} from "./create-queue.type.js";

type WaitingTaskType = {
    priority: number;
    signal: AbortSignal | undefined;
    start: () => void;
    /** Rejects the task and stops listening to its signal. */
    drop: (reason: unknown) => void;
    /** Whether it runs or was dropped, and only its place is left. */
    hasLeft: boolean;
};

/**
 * Returns a queue of tasks with priorities that can be paused, cleared and
 * waited for.
 *
 * Tasks run one at a time unless `concurrency` says more. A task that fails
 * rejects its own promise and the queue goes on.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @throws As a rejection of a task, the error of its `run`, the reason of its `signal`, or an `AbortError` `DOMException` when `clear` drops it.
 * @example
 * const uploads = createQueue({ concurrency: 2 });
 * void uploads.add({ run: async () => "photo" });
 * await uploads.add({ run: async () => "text", priority: 1 }) // "text"
 * await uploads.onIdle()
 * @see {@link createLimiter} Is one function to call for each task, and limits how many start in an interval.
 */
export function createQueue({
    concurrency = 1,
}: CreateQueueArgumentsType = {}): QueueType {
    assertCount({
        functionName: "createQueue",
        name: "concurrency",
        value: concurrency,
    });

    // `goneCount` tasks have left the line: every one before `head`, and the
    // aborted ones after it. They are removed in groups, because removing one
    // at a time is slow for a long list.
    let waiting: WaitingTaskType[] = [];
    let head = 0;
    let goneCount = 0;
    let idleListeners: (() => void)[] = [];
    let active = 0;
    let isPaused = false;

    /** Starts waiting tasks while there is room, and reports an idle queue. */
    function pump(): void {
        while (!isPaused && active < concurrency && head < waiting.length) {
            const task = waiting[head] as WaitingTaskType;
            head += 1;
            if (task.hasLeft) continue;
            task.hasLeft = true;
            goneCount += 1;
            // Its own listener, still to be called, rejects an aborted task.
            if (task.signal?.aborted) continue;

            active += 1;
            task.start();
        }

        if (goneCount * 2 >= waiting.length) {
            waiting = waiting.filter((task) => !task.hasLeft);
            head = 0;
            goneCount = 0;
        }
        if (active > 0 || getSize() > 0) return;

        const listeners = idleListeners;
        idleListeners = [];
        for (const listener of listeners) listener();
    }

    /** How many tasks wait. */
    function getSize(): number {
        return waiting.length - goneCount;
    }

    return {
        add: ({ run, priority = 0, signal }) =>
            new Promise((resolve, reject) => {
                if (signal?.aborted) {
                    reject(signal.reason);
                    return;
                }

                let stopListening: (() => void) | undefined;
                const task: WaitingTaskType = {
                    priority,
                    signal,
                    drop: (reason) => {
                        stopListening?.();
                        reject(reason);
                    },
                    start: () => {
                        stopListening?.();
                        // `run` is called in a later microtask, so it cannot
                        // reenter. The slot is free when the task settles, and
                        // `pump` comes after, so what awaits the task can still
                        // pause the queue.
                        void Promise.resolve()
                            .then(run)
                            .then(
                                (value) => {
                                    active -= 1;
                                    resolve(value);
                                },
                                (error: unknown) => {
                                    active -= 1;
                                    reject(error);
                                },
                            )
                            .then(pump);
                    },
                    hasLeft: false,
                };
                /** Takes an aborted task out of the queue. */
                const leave = (): void => {
                    if (!task.hasLeft) goneCount += 1;
                    task.hasLeft = true;
                    reject(signal?.reason);
                    pump();
                };
                if (signal) stopListening = addAbortListener(signal, leave);
                const place = findPlace({ waiting, head, priority });
                waiting.splice(place, 0, task);
                pump();
            }),
        pause: () => {
            isPaused = true;
        },
        resume: () => {
            isPaused = false;
            pump();
        },
        clear: () => {
            const dropped = waiting.filter((task) => !task.hasLeft);
            waiting = [];
            head = 0;
            goneCount = 0;
            for (const task of dropped) {
                task.drop(abortError("The queue was cleared."));
            }

            pump();
        },
        getSize,
        getActiveCount: () => active,
        onIdle: () =>
            new Promise((resolve) => {
                idleListeners.push(resolve);
                pump();
            }),
    };
}

/** The place from `head` on behind every task of the same or a higher priority. */
function findPlace({
    waiting,
    head,
    priority,
}: {
    waiting: readonly WaitingTaskType[];
    head: number;
    priority: number;
}): number {
    let low = head;
    let high = waiting.length;
    while (low < high) {
        const middle = (low + high) >>> 1;
        if ((waiting[middle] as WaitingTaskType).priority >= priority) {
            low = middle + 1;
        } else {
            high = middle;
        }
    }

    return low;
}
