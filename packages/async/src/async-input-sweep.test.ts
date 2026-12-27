import { describe, expect, it } from "vitest";
import * as asyncPackage from "./topics/async.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward numbers its types allow. The work given to it succeeds,
 * so a call may only return, resolve, or say with a `RangeError` of the
 * package which count it cannot use. Every argument is frozen, so a
 * mutation fails too. A stream is read to its end, and what a `create`
 * function returns is used once.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    createSchedule: {
        getNextTime: () => undefined,
        run: () => 1,
        onError: () => undefined,
    },
    chunkAsyncIterable: { source: [1, 2, 3], size: 2, maximumWait: 5 },
    createBatcher: {
        loadMany: async (keys: number[]) => keys,
        wait: 1,
        maximumSize: 2,
    },
    createCircuitBreaker: { failureThreshold: 2, openDuration: 5 },
    createKeyedMutex: undefined,
    createLatestRunner: { run: async () => 1 },
    createLimiter: { concurrency: 1, limit: 5, interval: 1 },
    createMutex: undefined,
    createQueue: { concurrency: 1 },
    createRateLimiter: { limit: 2, interval: 5, maximumKeys: 3 },
    createSemaphore: { permits: 2 },
    getBackoffDelay: {
        attempt: 1,
        baseDelay: 1,
        maximumDelay: 5,
        factor: 2,
    },
    isAbortError: new Error("x"),
    isTimeoutError: new Error("x"),
    iteratePages: {
        getPage: async () => ({ items: [] }),
        getNextCursor: () => undefined,
        maximumPages: 2,
    },
    mapAsyncIterable: {
        source: [1, 2, 3],
        mapper: (item: number) => item,
        concurrency: 2,
    },
    mergeAsyncIterables: [[1], [2]],
    onAbort: {
        signal: new AbortController().signal,
        listener: () => undefined,
    },
    poll: {
        run: () => true,
        interval: 1,
        timeout: 100,
        maximumAttempts: 2,
    },
    raceWithSignal: {
        promise: Promise.resolve(1),
        signal: new AbortController().signal,
    },
    resolveObject: { a: 1, b: Promise.resolve(2) },
    retry: {
        run: async () => 1,
        maximumAttempts: 2,
        baseDelay: 1,
        maximumDelay: 5,
    },
    sleep: { duration: 1 },
    timeoutAsyncIterable: { source: [1, 2], idleTimeout: 100 },
    toAsyncIterable: [1, 2],
    withTimeout: { run: async () => 1, timeout: 100 },
    yieldToEventLoop: undefined,
};

/** Uses what a `create` function returned, once for each of its methods. */
const uses: Record<string, (created: never) => unknown> = {
    createBatcher: (load: (key: number) => unknown) => load(1),
    createCircuitBreaker: (
        breaker: ReturnType<typeof asyncPackage.createCircuitBreaker>,
    ) => breaker.run(() => 1),
    createKeyedMutex: (
        mutex: ReturnType<typeof asyncPackage.createKeyedMutex>,
    ) => mutex.runExclusive({ key: "a", run: () => 1 }),
    createLatestRunner: (runner: { run: (input: number) => unknown }) =>
        runner.run(1),
    createLimiter: (limiter: (task: object) => unknown) =>
        limiter({ run: async () => 1 }),
    createMutex: (mutex: ReturnType<typeof asyncPackage.createMutex>) =>
        mutex.runExclusive({ run: () => 1 }),
    createQueue: (queue: ReturnType<typeof asyncPackage.createQueue>) =>
        queue.add({ run: () => 1 }),
    createRateLimiter: (
        limiter: ReturnType<typeof asyncPackage.createRateLimiter>,
    ) => {
        for (const cost of awkwardNumbers) limiter.consume({ key: "a", cost });
    },
    createSemaphore: (
        semaphore: ReturnType<typeof asyncPackage.createSemaphore>,
    ) => semaphore.runExclusive({ run: () => 1 }),
};

const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

/**
 * A field where an awkward number is a real answer: a wait of ever is a wait,
 * and a time limit of 0 is over at once.
 */
const skippedValues: Record<string, readonly number[]> = {
    "createBatcher.wait": [Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER],
    "sleep.duration": [Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER],
};

const functionNames = Object.entries(asyncPackage)
    // An error class is no function to call.
    .filter(
        ([name, value]) => typeof value === "function" && /^[a-z]/.test(name),
    )
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        async (name) => {
            const call = (
                asyncPackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name],
            )) {
                try {
                    const result = await call(argument);
                    if (name in uses) await uses[name]!(result as never);
                    if (isAsyncIterable(result)) {
                        for await (const item of result) {
                            expect(item).toBeDefined();
                        }
                    }
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as Error).message).toMatch(
                        new RegExp(`^${name}: \\w+ must be `),
                    );
                }
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    if (!isRecord(ordinary)) return [ordinary];

    const variants: unknown[] = [ordinary];
    for (const [field, value] of Object.entries(ordinary)) {
        if (typeof value !== "number") continue;
        for (const awkward of awkwardNumbers) {
            if (skippedValues[`${name}.${field}`]?.includes(awkward)) continue;
            variants.push({ ...ordinary, [field]: awkward });
        }
    }

    return variants.map((variant) => Object.freeze(variant));
}

/** Whether a result is a stream of items. */
function isAsyncIterable(value: unknown): value is AsyncIterable<unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        Symbol.asyncIterator in value
    );
}

/** Whether a value is an object with named fields. */
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
