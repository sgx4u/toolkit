import { closeIterator, openIterator } from "../utils/iterator.util.js";
import { withTimeout } from "../with-timeout/with-timeout.js";
import type { TimeoutAsyncIterableArgumentsType } from "./timeout-async-iterable.type.js";

/**
 * Passes on the items of a stream, and fails when the next one takes too long.
 *
 * Use it for a model answer or an upload that can stall halfway: a time limit
 * on the whole call would cut off a long stream that is healthy. Only the wait
 * for the source counts, so slow work in your own loop does not. On a timeout
 * or an abort the source is told to close, without waiting for it. Only a
 * stream can stop in the middle of a read, so pass the stream itself, or
 * {@link toAsyncIterable} of it, and change its items afterwards.
 *
 * @throws As a rejection of the loop, a `TimeoutError` `DOMException`, the reason of `signal`, or the error of `source`.
 * @example
 * for await (const item of timeoutAsyncIterable({ source: [1, 2], idleTimeout: 1000 })) {
 *     console.log(item); // 1, then 2
 * }
 * @see {@link withTimeout} Limits one call as a whole.
 */
export async function* timeoutAsyncIterable<Item>({
    source,
    idleTimeout,
    signal,
}: TimeoutAsyncIterableArgumentsType<Item>): AsyncGenerator<
    Awaited<Item>,
    void,
    undefined
> {
    const iterator = openIterator(source);
    let isReading = false;
    let isFinished = false;

    /** Reads one step. A source that fails here has closed itself. */
    async function readNext(): Promise<IteratorResult<Item>> {
        try {
            return await iterator.next();
        } catch (error) {
            isFinished = true;
            throw error;
        }
    }

    try {
        while (true) {
            isReading = true;
            const step = await withTimeout({
                run: async () => {
                    const next = await readNext();

                    // An array of promises gives each one at once, so the
                    // wait for its value belongs to the read.
                    return next.done === true
                        ? undefined
                        : { value: await next.value };
                },
                timeout: idleTimeout,
                signal,
            });
            isReading = false;
            if (step === undefined) {
                isFinished = true;
                return;
            }

            yield step.value;
        }
    } finally {
        if (!isFinished) await closeIterator({ iterator, isReading });
    }
}
