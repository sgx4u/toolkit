export type FlatMapAsyncArgumentsType<Item, Result> = {
    /** Items to map. */
    array: readonly Item[];
    /**
     * Maps one item to a result or an array of results. It may return a
     * promise. An array is flattened one level.
     */
    mapper: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => Result | readonly Result[] | Promise<Result | readonly Result[]>;
    /**
     * Most mapper calls in flight: a positive integer, or `Infinity`.
     *
     * @defaultValue `Infinity`
     */
    concurrency?: number;
    /**
     * An abort rejects the call with `signal.reason` and starts no queued item.
     * Calls already started are not cancelled.
     */
    signal?: AbortSignal;
    /**
     * When true, the first mapper failure rejects the call and starts no queued
     * item. When false, every item settles and the call rejects with an
     * `AggregateError` of the failures in input order.
     *
     * @defaultValue `true`
     */
    stopOnError?: boolean;
};
