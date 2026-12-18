export type FilterAsyncArgumentsType<Item> = {
    /** Items to filter. */
    array: readonly Item[];
    /** Reports whether to keep an item. It may return a promise. A truthy result keeps the item. */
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
     * When true, the first predicate failure rejects the call and starts no
     * queued item. When false, every item settles and the call rejects with an
     * `AggregateError` of the failures in input order.
     *
     * @defaultValue `true`
     */
    stopOnError?: boolean;
};
