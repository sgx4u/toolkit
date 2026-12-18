import { assertPositiveInteger } from "./number.util.js";

type RunPoolType<Item, Result> = {
    /** The public function that received the arguments. */
    functionName: string;
    /** The items to process, read in place. */
    array: readonly Item[];
    /** Called once per item, with the item, its index and `array`. */
    worker: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => Result | Promise<Result>;
    /** The most worker calls in flight. @defaultValue `Infinity` */
    concurrency?: number | undefined;
    /** Aborting stops the pool and rejects with `signal.reason`. */
    signal?: AbortSignal | undefined;
    /** Reject at the first failure. When false, every item settles. */
    stopOnError: boolean;
    /**
     * Asked after each item settles before the answer is known. Returning true
     * starts no queued item; outcomes that settle afterwards, failures
     * included, are ignored.
     */
    isAnswerKnown?: (() => boolean) | undefined;
    /** With `isAnswerKnown`, resolve as soon as it is true instead of waiting for calls in flight. */
    resolveWhenAnswerKnown?: boolean | undefined;
};

/**
 * Runs `worker` on every item with at most `concurrency` calls in flight and
 * returns one settled outcome per item, in input order.
 *
 * With `stopOnError` the promise rejects at the first failure, and without it
 * every item settles first. An abort rejects with `signal.reason`. Either way
 * no queued item starts afterwards; calls already started are not cancelled.
 * Once `isAnswerKnown` is true the same holds, and later outcomes are ignored.
 * When it stops early the returned outcomes hold only the items settled by
 * then.
 *
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 * @decision The array is read in place and never copied at the start, so every async function built on this pool sees the array as it is when each item starts.
 */
export async function runPool<Item, Result>({
    functionName,
    array,
    worker,
    concurrency = Number.POSITIVE_INFINITY,
    signal,
    stopOnError,
    isAnswerKnown,
    resolveWhenAnswerKnown = false,
}: RunPoolType<Item, Result>): Promise<PromiseSettledResult<Result>[]> {
    if (concurrency !== Number.POSITIVE_INFINITY) {
        assertPositiveInteger({
            functionName,
            name: "concurrency",
            value: concurrency,
        });
    }

    signal?.throwIfAborted();

    const outcomes: PromiseSettledResult<Result>[] = [];
    let nextIndex = 0;
    let stopped = false;
    let answered = false;
    let answer!: () => void;
    let stop!: (reason: unknown) => void;

    const failed = new Promise<never>((_resolve, reject) => {
        stop = (reason) => {
            stopped = true;
            reject(reason);
        };
    });
    const known = new Promise<void>((resolve) => {
        answer = resolve;
    });
    /** Rejects the pool with the abort reason. */
    const onAbort = (): void => {
        stop(signal?.reason);
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    /** Takes the next unstarted item until none is left or the pool stops. */
    async function runLane(): Promise<void> {
        while (!stopped && nextIndex < array.length) {
            const index = nextIndex++;
            try {
                const value = await worker(array[index] as Item, index, array);
                if (!answered) outcomes[index] = { status: "fulfilled", value };
            } catch (reason) {
                if (!answered) {
                    outcomes[index] = { status: "rejected", reason };
                    if (stopOnError) stop(reason);
                }
            }
            if (!answered && !stopped && isAnswerKnown?.()) {
                answered = true;
                stopped = true;
                if (resolveWhenAnswerKnown) answer();
            }
        }
    }

    const lanes = Array.from(
        { length: Math.min(concurrency, array.length) },
        runLane,
    );
    try {
        await Promise.race([Promise.all(lanes), failed, known]);
        return answered ? outcomes.filter(Boolean) : outcomes;
    } finally {
        signal?.removeEventListener("abort", onAbort);
    }
}

/**
 * Returns the fulfilled values in input order.
 *
 * @throws {AggregateError} When any outcome was rejected; its `errors` are the reasons in input order.
 */
export function valuesOf<Result>({
    functionName,
    outcomes,
}: {
    functionName: string;
    outcomes: readonly PromiseSettledResult<Result>[];
}): Result[] {
    const reasons: unknown[] = [];
    const values: Result[] = [];
    for (const outcome of outcomes) {
        if (outcome.status === "fulfilled") values.push(outcome.value);
        else reasons.push(outcome.reason);
    }
    if (reasons.length > 0) {
        throw new AggregateError(
            reasons,
            `${functionName}: ${reasons.length} of ${outcomes.length} items failed`,
        );
    }

    return values;
}
