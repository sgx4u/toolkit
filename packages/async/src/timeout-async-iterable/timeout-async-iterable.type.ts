import type { AsyncItemsType } from "../types/async-source.type.js";

export type TimeoutAsyncIterableArgumentsType<Item> = {
    /** The items to read, from an iterable, an async iterable or a stream. */
    source: AsyncItemsType<Item>;
    /**
     * The most milliseconds to wait for the next item. One longer than a timer
     * can wait is shortened to 2147483647.
     */
    idleTimeout: number;
    /** Ends the loop: it rejects with the abort reason. */
    signal?: AbortSignal | undefined;
};
