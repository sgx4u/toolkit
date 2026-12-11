import { assertFunction } from "./iteratee.util.js";
import { assertConcurrency } from "./number.util.js";
import { typeError } from "./errors.util.js";

/** Options shared by the concurrent async helpers. */
export type AsyncWorkOptionsType = {
    concurrency?: unknown;
    signal?: AbortSignal;
    stopOnError?: unknown;
};

/** Validated options for one async run. */
export type ResolvedAsyncWorkType = {
    concurrency: number;
    signal: AbortSignal | undefined;
    stopOnError: boolean;
};

/**
 * Checks the array, the worker function, and the concurrency options.
 *
 * An already-aborted signal is reported through the returned options. The
 * caller rejects with `signal.reason`.
 *
 * @throws {@link TypeError} When `array` is not an array, the worker is not a function, `concurrency` is not a number, `stopOnError` is not a boolean, or `signal` is present and is not an `AbortSignal`.
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 */
export function prepareAsyncWork<Item>({
    functionName,
    input,
    array,
    workerName,
    worker,
    options,
}: {
    functionName: string;
    input: unknown;
    array: unknown;
    workerName: string;
    worker: unknown;
    options: AsyncWorkOptionsType;
}): { items: readonly Item[]; work: ResolvedAsyncWorkType } {
    assertNotBareArray({ functionName, input, workerName });
    if (!Array.isArray(array)) {
        throw typeError({
            functionName: functionName,
            name: "array",
            requirement: "an array",
            received: array,
        });
    }

    assertFunction({
        functionName: functionName,
        name: workerName,
        value: worker,
    });
    const concurrency =
        assertConcurrency({
            functionName: functionName,
            name: "concurrency",
            value: options.concurrency,
        }) ?? Number.POSITIVE_INFINITY;
    if (
        options.stopOnError !== undefined &&
        typeof options.stopOnError !== "boolean"
    ) {
        throw typeError({
            functionName: functionName,
            name: "stopOnError",
            requirement: "a boolean",
            received: options.stopOnError,
        });
    }

    return {
        items: array as readonly Item[],
        work: {
            concurrency,
            signal: readSignal({ functionName, signal: options.signal }),
            stopOnError: options.stopOnError ?? true,
        },
    };
}

/**
 * The async helpers always need a worker, so a bare array can never be valid.
 * Naming the arguments object beats reporting `array` as `undefined`.
 *
 * @param input - The caller's whole argument.
 * @param workerName - The worker field, such as `"mapper"`, for the message.
 * @throws {@link TypeError} When `input` is an array.
 */
export function assertNotBareArray({
    functionName,
    input,
    workerName,
}: {
    functionName: string;
    input: unknown;
    workerName: string;
}): void {
    if (!Array.isArray(input)) return;

    throw typeError({
        functionName,
        name: "arguments",
        requirement: `an arguments object such as { array, ${workerName} }, not a bare array`,
        received: input,
    });
}

/**
 * Checks that a present `signal` can be read and listened to.
 *
 * The check reads `aborted`, `addEventListener` and `removeEventListener`
 * instead of using
 * `instanceof AbortSignal`, so a signal from another realm still passes.
 *
 * @returns The signal, or `undefined` when none was passed.
 * @throws {@link TypeError} When `signal` is present and is not an `AbortSignal`.
 */
export function readSignal({
    functionName,
    signal,
}: {
    functionName: string;
    signal: unknown;
}): AbortSignal | undefined {
    if (signal === undefined) return undefined;
    if (
        typeof signal === "object" &&
        signal !== null &&
        typeof (signal as { aborted?: unknown }).aborted === "boolean" &&
        typeof (signal as { addEventListener?: unknown }).addEventListener ===
            "function" &&
        typeof (signal as { removeEventListener?: unknown })
            .removeEventListener === "function"
    ) {
        return signal as AbortSignal;
    }

    throw typeError({
        functionName: functionName,
        name: "signal",
        requirement: "an AbortSignal",
        received: signal,
    });
}

/** Outcome of one item, in input order. */
export type WorkerOutcomeType<Result> =
    | { status: "fulfilled"; value: Result }
    | { status: "rejected"; reason: unknown };

/**
 * Runs `worker` for every item, preserving input order.
 *
 * At most `concurrency` calls are in flight. `Infinity` starts every item.
 * The first rejection rejects the returned promise when `stopOnError` is
 * true. Otherwise rejections are collected and the promise rejects with
 * `AggregateError` after every item settles. An aborted signal rejects with
 * the abort reason and stops starting work. Work that already started is
 * not cancelled. The length is read once, so a worker that adds or removes
 * items visits exactly the indexes the array had at the start, like
 * `Array#map`.
 *
 * @param work - Validated concurrency options.
 */
export async function runInPool<Item, Result>({
    items,
    work,
    worker,
    settle = false,
}: {
    items: readonly Item[];
    work: ResolvedAsyncWorkType;
    worker: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => Result | Promise<Result>;
    settle?: boolean | undefined;
}): Promise<WorkerOutcomeType<Result>[]> {
    if (work.signal?.aborted) {
        throw work.signal.reason;
    }

    const length = items.length;
    const outcomes: WorkerOutcomeType<Result>[] = new Array(length);
    if (length === 0) return outcomes;

    let nextIndex = 0;
    let inFlight = 0;
    let settledCount = 0;
    let stopped = false;

    return new Promise<WorkerOutcomeType<Result>[]>((resolve, reject) => {
        const onAbort = (): void => {
            stopped = true;
            reject(work.signal?.reason);
        };
        work.signal?.addEventListener("abort", onAbort, { once: true });

        const finish = (): void => {
            stopped = true;
            work.signal?.removeEventListener("abort", onAbort);
            if (settle) {
                resolve(outcomes);
                return;
            }

            if (!work.stopOnError) {
                const reasons: unknown[] = [];
                for (const outcome of outcomes) {
                    if (outcome.status === "rejected") {
                        reasons.push(outcome.reason);
                    }
                }

                if (reasons.length > 0) {
                    reject(
                        new AggregateError(
                            reasons,
                            `${reasons.length} async ${reasons.length === 1 ? "operation" : "operations"} failed.`,
                        ),
                    );

                    return;
                }
            }

            resolve(outcomes);
        };

        const launch = (): void => {
            while (inFlight < work.concurrency && nextIndex < length) {
                const index = nextIndex;
                nextIndex += 1;
                inFlight += 1;
                Promise.resolve()
                    .then(() => worker(items[index] as Item, index, items))
                    .then(
                        (value) => {
                            outcomes[index] = { status: "fulfilled", value };
                        },
                        (reason: unknown) => {
                            outcomes[index] = { status: "rejected", reason };
                            if (work.stopOnError && !settle && !stopped) {
                                stopped = true;
                                work.signal?.removeEventListener(
                                    "abort",
                                    onAbort,
                                );
                                reject(reason);
                            }
                        },
                    )
                    .finally(() => {
                        inFlight -= 1;
                        settledCount += 1;
                        if (stopped) return;
                        if (settledCount === length) {
                            finish();
                            return;
                        }

                        launch();
                    });
            }
        };

        launch();
    });
}

/**
 * Values from outcomes, in order.
 *
 * Call this only after a run that rejected failures itself.
 *
 * @returns The fulfilled values.
 */
export function fulfilledValues<Result>(
    outcomes: readonly WorkerOutcomeType<Result>[],
): Result[] {
    const values: Result[] = [];
    for (const outcome of outcomes) {
        values.push((outcome as { value: Result }).value);
    }

    return values;
}
