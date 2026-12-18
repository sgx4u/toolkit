export type FindAsyncArgumentsType<Item> = {
    /** Items to test. */
    array: readonly Item[];
    /** Reports whether an item is the match. It may return a promise. A truthy result is a match. */
    predicate: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => boolean | Promise<boolean>;
    /**
     * Most predicate calls in flight: a positive integer, or `Infinity`.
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
     * When true, the first predicate failure below the lowest known match
     * rejects the call and starts no queued item. When false, a failure does
     * not stop the run, and the call rejects with an `AggregateError` of the
     * failures below the match that settled before the call resolved, in input
     * order.
     *
     * @defaultValue `true`
     */
    stopOnError?: boolean;
};
