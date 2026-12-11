export type FilterAsyncArgumentsType<Item> = {
    /** The array is not mutated. */
    array: readonly Item[];
    /**
     * Reports whether to keep an item. It may return a promise.
     */
    predicate: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => boolean | Promise<boolean>;
    /**
     * Maximum number of predicate calls in flight.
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
     * When true, the first predicate failure rejects the promise.
     * @defaultValue true
     */
    stopOnError?: boolean;
};
