import type { AsyncItemsType } from "../types/async-source.type.js";
import { closeIterator, openIterator } from "../utils/iterator.util.js";
import type { SourceIteratorType } from "../utils/iterator.util.js";

/** The items a source gives. */
type ItemOfType<Source> =
    Source extends AsyncItemsType<infer Item> ? Awaited<Item> : never;

/** An item a source gave, or the error it failed with. */
type ReadType<Item> =
    | { iterator: SourceIteratorType<Item>; value: Item }
    | { iterator: SourceIteratorType<Item>; error: unknown };

/**
 * Reads several streams at once and gives their items as they arrive.
 *
 * Items of one source keep their order; between sources, the one that is ready
 * first comes first. One item of each source is read ahead. The loop ends when
 * every source has ended. A failure of one source ends the loop and closes the
 * others, and so does leaving the loop early. Both wait until those have
 * closed, but not for one that is still reading, which may never answer. No
 * sources give no items.
 *
 * @throws As a rejection of the loop, the error of a source.
 * @example
 * for await (const item of mergeAsyncIterables([[1, 2], ["a"]])) {
 *     console.log(item); // 1, "a", 2
 * }
 * @see {@link mapAsyncIterable} Works on several items of one source at once.
 */
export async function* mergeAsyncIterables<
    Source extends AsyncItemsType<unknown>,
>(
    sources: readonly Source[],
): AsyncGenerator<ItemOfType<Source>, void, undefined> {
    type Item = ItemOfType<Source>;
    const open = new Set<SourceIteratorType<Item>>();
    const reading = new Set<SourceIteratorType<Item>>();
    const ready: ReadType<Item>[] = [];
    let wake = (): void => undefined;

    /**
     * Reads one item and puts it in line. A race between all sources would
     * add a handler to a quiet one for every item of the others.
     */
    async function read(iterator: SourceIteratorType<Item>): Promise<void> {
        let isOpen = false;
        try {
            reading.add(iterator);
            const step = await iterator.next();
            reading.delete(iterator);
            if (step.done === true) {
                open.delete(iterator);
            } else {
                isOpen = true;
                // An array of promises gives each one at once, so its value is
                // awaited here, where it does not hold up the other sources.
                ready.push({ iterator, value: await step.value });
            }
        } catch (error) {
            // A source that fails to read has closed itself.
            if (!isOpen) open.delete(iterator);
            ready.push({ iterator, error });
        }

        wake();
    }

    try {
        for (const source of sources) {
            const iterator = openIterator(source as AsyncItemsType<Item>);
            open.add(iterator);
            void read(iterator);
        }

        while (open.size > 0 || ready.length > 0) {
            const result = ready.shift();
            if (result === undefined) {
                await new Promise<void>((resolve) => {
                    wake = resolve;
                });
                continue;
            }

            if ("error" in result) throw result.error;

            void read(result.iterator);
            yield result.value;
        }
    } finally {
        // All at once, and the error of a source matters more than one from
        // closing another.
        await Promise.allSettled(
            [...open].map((iterator) =>
                closeIterator({ iterator, isReading: reading.has(iterator) }),
            ),
        );
    }
}
