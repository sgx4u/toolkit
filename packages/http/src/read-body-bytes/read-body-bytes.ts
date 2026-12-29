import { onAbort } from "@sgx4u/async";
import { assertNotNegative } from "../utils/assert-number.util.js";
import { createTooLargeError } from "../utils/too-large-error.util.js";
import type { ReadBodyBytesArgumentsType } from "./read-body-bytes.type.js";

const defaultMaximumSize = 100 * 1024 * 1024;

/**
 * Reads the whole body of a response or a request, up to a size.
 *
 * The bytes are counted as they arrive, after the platform has decoded a
 * compressed body, so a small download that unpacks into a huge one is stopped
 * too. When the body is too large, the signal aborts or `onProgress` throws,
 * the stream is cancelled. A message without a body gives empty bytes and no
 * progress call.
 *
 * @returns A promise of the bytes of the body.
 * @throws As a rejection, a {@link ResponseBodyError} for a body above
 * `maximumSize`, the reason of `signal`, the error of the stream or of
 * `onProgress`, or a `RangeError` when `maximumSize` is negative or `NaN`, the
 * body was already read or is locked, its stream gives strings, or it is a
 * request in a browser that has no `Request.body`.
 * @example
 * await readBodyBytes({ body: new Response("abc") }) // Uint8Array [97, 98, 99]
 * await readBodyBytes({ body: new Response("abc"), maximumSize: 2 })
 * // rejects with a ResponseBodyError, details.reason "too-large"
 * @see {@link createFetchClient} Applies the limit to every response it reads.
 */
export async function readBodyBytes({
    body,
    maximumSize = defaultMaximumSize,
    onProgress,
    signal,
}: ReadBodyBytesArgumentsType): Promise<Uint8Array> {
    assertNotNegative({
        functionName: "readBodyBytes",
        name: "maximumSize",
        value: maximumSize,
    });
    // A used body can look empty, so it is refused.
    if (body.bodyUsed || body.body?.locked) {
        throw new RangeError(
            `readBodyBytes: body must be unread and unlocked, received a ${body.bodyUsed ? "used" : "locked"} one`,
        );
    }
    // Some browsers have no `Request.body`, against what its type says.
    if (body.body === undefined) {
        throw new RangeError(
            "readBodyBytes: body must have a stream, received one without (a request in a browser that has no Request.body)",
        );
    }
    if (body.body === null) {
        signal?.throwIfAborted();
        return new Uint8Array(0);
    }

    const reader = body.body.getReader();
    // Cancelling also ends a read that is waiting for a stalled server.
    const stopListening = onAbort({
        signal,
        listener: (reason) => {
            reader.cancel(reason).catch(() => undefined);
        },
    });
    const chunks: Uint8Array[] = [];
    let total = readDeclaredSize(body.headers);
    let loaded = 0;
    try {
        for (;;) {
            signal?.throwIfAborted();
            const { done, value } = await reader.read();
            signal?.throwIfAborted();
            if (done) break;

            const chunk = value as Uint8Array | string;
            // A text has no `byteLength`, so no limit would stop it.
            if (typeof chunk === "string") {
                throw new RangeError(
                    "readBodyBytes: body must give Uint8Array chunks, received a string",
                );
            }

            loaded += chunk.byteLength;
            if (loaded > maximumSize) {
                throw createTooLargeError(maximumSize);
            }

            chunks.push(chunk);
            // A browser can hide the encoding of another origin's response.
            if (total !== undefined && loaded > total) total = undefined;
            onProgress?.({ loaded, total });
        }
    } catch (error) {
        reader.cancel(error).catch(() => undefined);
        // A stream that the same signal stopped fails with its own error.
        signal?.throwIfAborted();
        throw error;
    } finally {
        stopListening();
    }

    return joinChunks(chunks, loaded);
}

/** The size of a body that is not encoded, as its `Content-Length` says. */
function readDeclaredSize(headers: Headers): number | undefined {
    const length = headers.get("content-length");
    if (length === null || headers.has("content-encoding")) return undefined;

    return /^\d+$/.test(length) ? Number(length) : undefined;
}

/** Copies the chunks into one array, once, so the reading stays linear. */
function joinChunks(chunks: Uint8Array[], size: number): Uint8Array {
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
    }

    return bytes;
}
