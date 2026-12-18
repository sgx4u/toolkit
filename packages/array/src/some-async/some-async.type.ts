export type SomeAsyncArgumentsType<Item> = {
    /** Items to test. */
    array: readonly Item[];
    /**
     * Reports whether an item matches. It may return a promise. A truthy result
     * is a match.
     */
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
     * Calls already started are not cancelled, and their results are dropped.
     *
     * @defaultValue No signal.
     */
    signal?: AbortSignal;
    /**
     * When `true`, the first predicate failure before the answer is known
     * rejects the call and starts no queued item. When `false`, a failure does
     * not stop the run, and the call rejects with an `AggregateError` of the
     * failures that settled before the answer was known, in input order.
     *
     * @defaultValue `true`
     */
    stopOnError?: boolean;
};
