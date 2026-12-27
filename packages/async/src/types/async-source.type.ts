/** A source of items a function can read: an async iterable or a plain one. */
export type AsyncSourceType<Item> = AsyncIterable<Item> | Iterable<Item>;

/** Something that gives items: an iterable, an async iterable or a stream. */
export type AsyncItemsType<Item> = AsyncSourceType<Item> | ReadableStream<Item>;
