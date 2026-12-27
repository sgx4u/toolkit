import { toAsyncIterable } from "@sgx4u/async";

/** The text, or the UTF-8 bytes, of one piece of a stream. */
type ChunkType = string | Uint8Array;

/**
 * Yields the text of each chunk of an async iterable or a `ReadableStream`.
 * Bytes are read as UTF-8, and a character may be split between two chunks.
 */
export async function* readChunks(
    source: AsyncIterable<ChunkType> | ReadableStream<ChunkType>,
): AsyncGenerator<string, void, undefined> {
    const decoder = new TextDecoder();
    for await (const chunk of toAsyncIterable(source)) {
        yield typeof chunk === "string"
            ? chunk
            : decoder.decode(chunk, { stream: true });
    }

    // The bytes of a character that the source cut off.
    const rest = decoder.decode();
    if (rest !== "") yield rest;
}
