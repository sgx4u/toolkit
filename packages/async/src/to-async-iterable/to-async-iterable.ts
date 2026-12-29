import type { AsyncItemsType } from "../types/async-source.type.js";
import { closeIterator, openIterator } from "../utils/iterator.util.js";
import type { SourceIteratorType } from "../utils/iterator.util.js";

/**
 * Reads an array, a stream or another source of items as an async iterable.
 *
 * It takes an iterable, an async iterable, a `ReadableStream`, or a promise of
 * one, so one `for await` loop reads them all. A `ReadableStream` is read
 * through its reader, which also works in browsers where a stream is not
 * iterable. Leaving the loop early cancels the stream or closes the source, and
 * so does an item that is a promise and rejects. A stream is cancelled at once,
 * also while an item is still being read.
 *
 * @throws As a rejection of the loop, the error of the source.
 * @example
 * for await (const bytes of toAsyncIterable(new Blob(["hi"]).stream())) {
 *     bytes.length // 2
 * }
 * @see {@link mapAsyncIterable} Changes each item.
 */
export function toAsyncIterable<Item>(
    source: AsyncItemsType<Item> | Promise<AsyncItemsType<Item>>,
): AsyncIterableIterator<Awaited<Item>, void, undefined> {
    let opened: Promise<SourceIteratorType<Item>> | undefined;
    let isFinished = false;
    // A promise that rejects before the loop starts is thrown by the loop, so
    // it must not count as unhandled until then.
    void Promise.resolve(source).catch(() => undefined);

    /** Starts reading the source the first time it is needed. */
    function open(): Promise<SourceIteratorType<Item>> {
        opened ??= (async () => openIterator(await source))();

        return opened;
    }

    return {
        async next() {
            if (isFinished) return { done: true, value: undefined };

            const iterator = await open();
            const step = await iterator.next();
            if (step.done === true) {
                isFinished = true;
                return { done: true, value: undefined };
            }

            // An iterable of promises gives their values, as `for await` does.
            try {
                return { done: false, value: await step.value };
            } catch (error) {
                isFinished = true;
                // The error of the item matters more than one from closing.
                await closeIterator({ iterator, isReading: false }).catch(
                    () => undefined,
                );
                throw error;
            }
        },
        async return() {
            if (!isFinished) {
                isFinished = true;
                await (await open()).return?.();
            }

            return { done: true, value: undefined };
        },
        [Symbol.asyncIterator]() {
            return this;
        },
    };
}
