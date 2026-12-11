export type MapAsyncArgumentsType<Item, Result> = {
    /** The array is not mutated. */
    array: readonly Item[];
    /**
     * Maps one item to a result. It may return a promise.
     */
    mapper: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => Result | Promise<Result>;
    /**
     * Maximum number of mapper calls in flight.
     *
     * A positive integer, or `Infinity`.
     * @defaultValue Infinity
     */
    concurrency?: number;
    /**
     * An abort rejects with `signal.reason` at once, and no item starts
     * after it. Calls already in flight are not cancelled, and their results
     * are dropped.
     */
    signal?: AbortSignal;
    /**
     * When true, the first mapper failure rejects the promise.
     *
     * When false, every item runs and the promise rejects with
     * `AggregateError` if any mapper failed.
     * @defaultValue true
     */
    stopOnError?: boolean;
};
