import { assertCount } from "../utils/assert.util.js";
import { closeIterator, openIterator } from "../utils/iterator.util.js";
import type { MapAsyncIterableArgumentsType } from "./map-async-iterable.type.js";

/**
 * Changes each item of a stream, several at a time if you want.
 *
 * Results come in the order of the items. Nothing is read before the loop
 * asks for it, and at most `concurrency` items are read ahead of the loop, so
 * a source larger than memory works. A failure of `mapper` or of the source
 * ends the loop after the results before it. Leaving the loop early closes the
 * source, and no further item is read or mapped.
 *
 * @throws As a rejection of the loop, the error of `mapper` or of `source`, or a `RangeError` when `concurrency` is not a positive integer or `Infinity`.
 * @example
 * const doubled = mapAsyncIterable({
 *     source: [1, 2, 3],
 *     mapper: async (item) => item * 2,
 *     concurrency: 2,
 * });
 * for await (const item of doubled) console.log(item); // 2, 4, 6
 * @see {@link chunkAsyncIterable} Groups items.
 */
export async function* mapAsyncIterable<Item, Result>({
    source,
    mapper,
    concurrency = 1,
}: MapAsyncIterableArgumentsType<Item, Result>): AsyncGenerator<
    Result,
    void,
    undefined
> {
    assertCount({
        functionName: "mapAsyncIterable",
        name: "concurrency",
        value: concurrency,
    });

    const iterator = openIterator(source);
    const pending: Promise<{ value: Result } | undefined>[] = [];
    let index = 0;
    let isReading = false;
    // The source has ended or failed, or the loop wants no more of it.
    let isFinished = false;

    /** Reads items one after another while there is room for more work. */
    function readAhead(): void {
        if (isReading || isFinished || pending.length >= concurrency) return;

        isReading = true;
        const read = (async () => iterator.next())();
        const result = read.then(
            async (step) => {
                isReading = false;
                if (step.done === true) isFinished = true;
                if (isFinished || step.done === true) return undefined;

                const value = mapper(step.value, index++);
                readAhead();

                return { value: await value };
            },
            (error: unknown) => {
                // A source that fails here has closed itself.
                isFinished = true;
                throw error;
            },
        );
        // The loop below reports a failure when it gets there.
        result.catch(() => undefined);
        pending.push(result);
    }

    try {
        while (true) {
            readAhead();
            const result = await pending[0];
            pending.shift();
            if (result === undefined) return;
            yield result.value;
        }
    } catch (error) {
        if (!isFinished) {
            isFinished = true;
            // The error of the work matters more than one from closing.
            await closeIterator({ iterator, isReading }).catch(() => undefined);
        }

        throw error;
    } finally {
        if (!isFinished) {
            isFinished = true;
            await closeIterator({ iterator, isReading });
        }
    }
}
