import type { ReduceAsyncArgumentsType } from "./reduce-async.type.js";
import { typeError } from "../utils/errors.util.js";
import { assertFunction } from "../utils/iteratee.util.js";
import { assertNotBareArray } from "../utils/argument-record.util.js";
import { readSignal } from "../utils/async-pool.util.js";

/**
 * Reduces the array from left to right, waiting for each step.
 *
 * Steps run one at a time. `initialValue` is required, though it may be
 * `undefined`. An empty array resolves to that value. The returned promise
 * rejects when the arguments are a bare array, when `array` is not an array,
 * when `reducer` is not a function, when `initialValue` is missing, when
 * `signal` is not an `AbortSignal`, or as soon as `signal` aborts, even while a
 * step is still pending. A step that is already running is not cancelled.
 *
 * @throws {@link TypeError} When the arguments are a bare array instead of an object, `array` is not an array, `reducer` is not a function, `initialValue` is missing, or `signal` is present and is not an `AbortSignal`.
 */
export async function reduceAsync<Item, Result>(
    reduceAsyncArguments: ReduceAsyncArgumentsType<Item, Result>,
): Promise<Result> {
    assertNotBareArray({
        functionName: "reduceAsync",
        input: reduceAsyncArguments,
        fieldName: "reducer",
    });
    if (reduceAsyncArguments === undefined || reduceAsyncArguments === null) {
        throw typeError({
            functionName: "reduceAsync",
            name: "array",
            requirement: "an array",
            received: undefined,
        });
    }

    const received = reduceAsyncArguments;
    const array = received.array;
    if (!Array.isArray(array)) {
        throw typeError({
            functionName: "reduceAsync",
            name: "array",
            requirement: "an array",
            received: array,
        });
    }

    assertFunction({
        functionName: "reduceAsync",
        name: "reducer",
        value: received.reducer,
    });
    // Present but undefined is a valid accumulator, as in Array#reduce;
    // `in` also sees an inherited field.
    if (!("initialValue" in received)) {
        throw typeError({
            functionName: "reduceAsync",
            name: "initialValue",
            requirement: "provided",
            received: undefined,
        });
    }

    const reducer = received.reducer;
    const signal = readSignal({
        functionName: "reduceAsync",
        signal: received.signal,
    });
    if (signal?.aborted) {
        throw signal.reason;
    }

    if (signal === undefined) {
        return reduceSteps({
            array: array as readonly Item[],
            reducer,
            initialValue: received.initialValue,
            signal,
        });
    }

    // The listener goes on before the first step runs, because the first
    // reducer call can abort synchronously. The promise executor runs at
    // once, so rejectAborted is set before onAbort can be called.
    let rejectAborted!: (reason: unknown) => void;
    const aborted = new Promise<never>((_resolve, reject) => {
        rejectAborted = reject;
    });
    const onAbort = (): void => {
        rejectAborted(signal.reason);
    };
    signal.addEventListener("abort", onAbort, { once: true });
    const steps = reduceSteps({
        array: array as readonly Item[],
        reducer,
        initialValue: received.initialValue,
        signal,
    });
    try {
        return await Promise.race([steps, aborted]);
    } finally {
        signal.removeEventListener("abort", onAbort);
        // The race may settle through the abort first; this keeps the steps'
        // later rejection from being reported as unhandled.
        steps.catch(() => {});
    }
}

/**
 * Awaits each reducer step in order, and starts no step after `signal`
 * aborts.
 */
async function reduceSteps<Item, Result>({
    array,
    reducer,
    initialValue,
    signal,
}: {
    array: readonly Item[];
    reducer: ReduceAsyncArgumentsType<Item, Result>["reducer"];
    initialValue: Result;
    signal: AbortSignal | undefined;
}): Promise<Result> {
    let accumulator = initialValue;
    // Read once, as Array#reduce and the pool helpers do, so a reducer that
    // grows the array cannot extend the walk.
    const length = array.length;
    for (let index = 0; index < length; index += 1) {
        if (signal?.aborted) throw signal.reason;
        accumulator = await reducer(
            accumulator,
            array[index] as Item,
            index,
            array,
        );
    }

    return accumulator;
}
