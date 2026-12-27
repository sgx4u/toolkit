import { describe, expect, it } from "vitest";
import * as asyncPackage from "./topics/async.topic.js";

/**
 * The most one call may take. No export reads text, so the hostile input
 * here is a count far past any real one: a loop that follows it unbounded
 * takes much longer than this.
 */
const timeLimitMs = 2000;
const hugeCount = 1e12;

/** One hostile argument for each export, keyed by its name. */
const hostileArguments: Record<string, unknown> = {
    chunkAsyncIterable: {
        source: [1],
        size: hugeCount,
        maximumWait: hugeCount,
    },
    createBatcher: { loadMany: async () => [], maximumSize: hugeCount },
    createCircuitBreaker: {
        failureThreshold: hugeCount,
        openDuration: hugeCount,
    },
    createKeyedMutex: undefined,
    createLatestRunner: { run: async () => 1 },
    createLimiter: { concurrency: hugeCount, limit: hugeCount },
    createMutex: undefined,
    createQueue: { concurrency: hugeCount },
    createRateLimiter: { limit: hugeCount, interval: hugeCount },
    createSchedule: {
        getNextTime: () => undefined,
        run: () => 1,
        onError: () => undefined,
    },
    createSemaphore: { permits: hugeCount },
    getBackoffDelay: { attempt: hugeCount },
    isAbortError: { name: "x".repeat(1_000_000) },
    isTimeoutError: { name: "x".repeat(1_000_000) },
    iteratePages: {
        getPage: async () => ({}),
        getNextCursor: () => "same",
        maximumPages: hugeCount,
    },
    mapAsyncIterable: {
        source: Array.from({ length: 10_000 }, (_, index) => index),
        mapper: (item: number) => item,
        concurrency: hugeCount,
    },
    mergeAsyncIterables: Array.from({ length: 1000 }, () => [1]),
    onAbort: {
        signal: new AbortController().signal,
        listener: () => undefined,
    },
    poll: { run: () => true, maximumAttempts: hugeCount },
    raceWithSignal: {
        promise: new Promise(() => undefined),
        signal: AbortSignal.abort(),
    },
    resolveObject: Object.fromEntries(
        Array.from({ length: 10_000 }, (_, index) => [`key ${index}`, index]),
    ),
    retry: {
        run: () => Promise.reject(new Error("down")),
        maximumAttempts: hugeCount,
        baseDelay: 0,
        // The attempts have no hidden limit, so a signal ends them.
        signal: AbortSignal.timeout(200),
    },
    sleep: { duration: hugeCount, signal: AbortSignal.abort() },
    timeoutAsyncIterable: { source: [1], idleTimeout: hugeCount },
    toAsyncIterable: Array.from({ length: 10_000 }, () => 1),
    withTimeout: { run: async () => 1, timeout: hugeCount },
    yieldToEventLoop: undefined,
};

/** Uses what a `create` function returned, 5000 times. */
const uses: Record<string, (created: never) => unknown> = {
    createBatcher: (load: (key: number) => Promise<unknown>) =>
        Promise.allSettled(manyIndexes.map((key) => load(key))),
    createCircuitBreaker: (
        breaker: ReturnType<typeof asyncPackage.createCircuitBreaker>,
    ) =>
        Promise.allSettled(
            manyIndexes.map(() =>
                breaker.run(() => Promise.reject(new Error("down"))),
            ),
        ),
    createKeyedMutex: (
        mutex: ReturnType<typeof asyncPackage.createKeyedMutex>,
    ) =>
        Promise.all(
            manyIndexes.map((index) =>
                mutex.runExclusive({ key: String(index), run: () => 1 }),
            ),
        ),
    createLatestRunner: (runner: {
        run: (input: number) => Promise<unknown>;
    }) => Promise.allSettled(manyIndexes.map((input) => runner.run(input))),
    createLimiter: (limiter: (task: object) => unknown) =>
        Promise.all(manyIndexes.map(() => limiter({ run: async () => 1 }))),
    createMutex: (mutex: ReturnType<typeof asyncPackage.createMutex>) =>
        Promise.all(
            manyIndexes.map(() => mutex.runExclusive({ run: () => 1 })),
        ),
    createQueue: (queue: ReturnType<typeof asyncPackage.createQueue>) =>
        Promise.all(manyIndexes.map(() => queue.add({ run: () => 1 }))),
    createRateLimiter: (
        limiter: ReturnType<typeof asyncPackage.createRateLimiter>,
    ) => {
        for (const _index of manyIndexes) limiter.consume({ key: "a" });
    },
    createSemaphore: (
        semaphore: ReturnType<typeof asyncPackage.createSemaphore>,
    ) =>
        Promise.all(
            manyIndexes.map(() => semaphore.runExclusive({ run: () => 1 })),
        ),
};

const manyIndexes = Array.from({ length: 5000 }, (_, index) => index);

const functionNames = Object.entries(asyncPackage)
    // An error class is no function to call.
    .filter(
        ([name, value]) => typeof value === "function" && /^[a-z]/.test(name),
    )
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it("has a hostile argument for every export", () => {
        expect(Object.keys(hostileArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s finishes a huge count", async (name) => {
        const call = (
            asyncPackage as unknown as Record<
                string,
                (argument: unknown) => unknown
            >
        )[name]!;
        const started = performance.now();

        try {
            const result = await call(hostileArguments[name]);
            if (name in uses) await uses[name]!(result as never);
            if (Symbol.asyncIterator in Object(result)) {
                for await (const item of result as AsyncIterable<unknown>) {
                    expect(item).toBeDefined();
                }
            }
        } catch {
            // Only the time matters here.
        }

        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });
});
