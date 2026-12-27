export type MapAsyncArgumentsType<Item, Result> = {
    /** Items to map. */
    array: readonly Item[];
    /** Maps one item to a result. It may return a promise. */
    mapper: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => Result | Promise<Result>;
    /**
     * Most mapper calls in flight: a positive integer, or `Infinity`.
     *
     * @defaultValue `Infinity`
     */
    concurrency?: number;
    /**
     * An abort rejects the call with `signal.reason` and starts no queued item.
     * Calls already started are not cancelled.
     *
     * @defaultValue No signal.
     */
    signal?: AbortSignal;
    /**
     * When true, the first mapper failure rejects the call. When false, every
     * item settles and the call rejects with an `AggregateError` of the
     * failures in input order.
     *
     * @defaultValue `true`
     */
    stopOnError?: boolean;
};
