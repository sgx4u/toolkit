import type { AsyncItemsType } from "../types/async-source.type.js";

export type MapAsyncIterableArgumentsType<Item, Result> = {
    /** The items to read, from an iterable, an async iterable or a stream. */
    source: AsyncItemsType<Item>;
    /** Turns an item into a result. It gets the item and its index. */
    mapper: (item: Item, index: number) => Promise<Result> | Result;
    /**
     * How many items are worked on at once at most.
     *
     * @defaultValue 1
     */
    concurrency?: number;
};
