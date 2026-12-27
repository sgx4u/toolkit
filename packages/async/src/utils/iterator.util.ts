import type { AsyncItemsType } from "../types/async-source.type.js";

/** What reads a source item by item, async or not. */
export type SourceIteratorType<Item> = AsyncIterator<Item> | Iterator<Item>;

/**
 * Starts reading a source: a stream, an async iterable or an iterable.
 *
 * A stream is read through its reader, because in some browsers it is not
 * iterable, and because its own iterator cannot be stopped during a read.
 */
export function openIterator<Item>(
    source: AsyncItemsType<Item>,
): SourceIteratorType<Item> {
    // `Object` lets `in` look at a string, which is an iterable too.
    if ("getReader" in Object(source)) {
        return openStream(source as ReadableStream<Item>);
    }
    if (Symbol.asyncIterator in Object(source)) {
        return (source as AsyncIterable<Item>)[Symbol.asyncIterator]();
    }

    return (source as Iterable<Item>)[Symbol.iterator]();
}

/** Reads a stream so that closing cancels it at once, also during a read. */
function openStream<Item>(stream: ReadableStream<Item>): AsyncIterator<Item> {
    const reader = stream.getReader();
    let isDone = false;

    return {
        async next() {
            if (isDone) return { done: true, value: undefined };

            // Unlocked at the end or on an error, as `for await` leaves a stream.
            const step = await reader.read().catch((error: unknown) => {
                isDone = true;
                reader.releaseLock();
                throw error;
            });
            if (!step.done) return { done: false, value: step.value };

            isDone = true;
            reader.releaseLock();

            return { done: true, value: undefined };
        },
        async return() {
            // Cancelling a stream that failed rejects with the error already thrown.
            await reader.cancel().catch(() => undefined);
            reader.releaseLock();

            return { done: true, value: undefined };
        },
    };
}

/**
 * Tells a source that no more items are wanted.
 *
 * It waits for the source to close, except while an item is still being read:
 * a source that hangs would then hang the caller too.
 */
export async function closeIterator<Item>({
    iterator,
    isReading,
}: {
    iterator: SourceIteratorType<Item>;
    isReading: boolean;
}): Promise<void> {
    const closed = (async () => iterator.return?.())();
    if (isReading) closed.catch(() => undefined);
    else await closed;
}
