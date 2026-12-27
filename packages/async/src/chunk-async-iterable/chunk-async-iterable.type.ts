import type { AsyncItemsType } from "../types/async-source.type.js";

export type ChunkAsyncIterableArgumentsType<Item> = {
    /** The items to read, from an iterable, an async iterable or a stream. */
    source: AsyncItemsType<Item>;
    /** The most items of one group, a positive integer or `Infinity`. */
    size: number;
    /**
     * The most milliseconds the first item of a group waits for the group to
     * fill up. A time over 2147483647, about 24.8 days, is cut to that.
     *
     * @defaultValue no limit
     */
    maximumWait?: number;
};
