export type ForEachAsyncArgumentsType<Item> = {
    /** Items to visit. */
    array: readonly Item[];
    /** Visits one item. It may return a promise. The result is ignored. */
    visitor: (item: Item, index: number, array: readonly Item[]) => unknown;
    /**
     * Most visitor calls in flight: a positive integer, or `Infinity`.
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
     * When true, the first visitor failure rejects the call and starts no
     * queued item. When false, every item settles and the call rejects with an
     * `AggregateError` of the failures in input order.
     *
     * @defaultValue `true`
     */
    stopOnError?: boolean;
};
