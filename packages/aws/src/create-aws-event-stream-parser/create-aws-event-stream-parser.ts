import { getCrc32 } from "@sgx4u/data-format";
import { createArgumentError } from "../utils/argument.util.js";
import type {
    AwsEventStreamHeaderValueType,
    AwsEventStreamMessageType,
    AwsEventStreamParserType,
    CreateAwsEventStreamParserArgumentsType,
} from "./create-aws-event-stream-parser.type.js";

const functionName = "createAwsEventStreamParser";
/** The two lengths of a message and their checksum. */
const preludeLength = 12;
/** A prelude and the checksum at the end. */
const shortestMessage = preludeLength + 4;

/**
 * Makes a parser for the binary `application/vnd.amazon.eventstream` format,
 * in which Amazon Bedrock streams a model reply.
 *
 * Feed it the bytes of a response as they arrive. The messages are the same
 * however the stream is cut into pieces, and both CRC-32 checksums of each
 * are checked. A piece that is an `ArrayBuffer` or another view of one is
 * read as its bytes; anything else, such as a `Blob` or text, is refused.
 *
 * A message whose `:message-type` header is `exception` or `error` is returned
 * like any other, so check that header: the request has already answered with
 * status 200. The payload stays bytes; in a reply of Bedrock's
 * `InvokeModelWithResponseStream` it is JSON that holds Base64.
 *
 * Use one parser for one stream. After `feed` throws, the messages of that
 * call are lost, and the parser throws the same error until `reset`.
 *
 * @throws {RangeError} When `maximumMessageSize` is not above 0; from `feed`
 * when `chunk` is not bytes, or the bytes are not such a stream, do not match a
 * checksum or announce a message over `maximumMessageSize`; and from `flush`
 * when the stream ended inside a message.
 *
 * @example
 * const parser = createAwsEventStreamParser();
 * const response = await fetch(request.url, { ...request, body });
 * // An error answer is JSON, not an event stream.
 * if (!response.ok) throw new Error(await response.text());
 * for await (const chunk of response.body!) {
 *     for (const { headers, payload } of parser.feed(chunk)) {
 *         const text = new TextDecoder().decode(payload);
 *         // An error after status 200 is a message too.
 *         if (headers[":message-type"] !== "event") throw new Error(text);
 *         console.log(headers[":event-type"], text);
 *     }
 * }
 *
 * parser.flush();
 * @see {@link signAwsRequest} Signs the request whose reply is read.
 */
export function createAwsEventStreamParser({
    maximumMessageSize = 24 * 1024 * 1024,
}: CreateAwsEventStreamParserArgumentsType = {}): AwsEventStreamParserType {
    if (!(maximumMessageSize > 0)) {
        throw createArgumentError(
            functionName,
            "maximumMessageSize",
            "a number above 0",
            String(maximumMessageSize),
        );
    }

    let buffer = new Uint8Array(0);
    /** How many bytes of the buffer are filled. */
    let length = 0;
    let failure: unknown;

    /** Appends a chunk, doubling the buffer so that copying stays linear. */
    function append(chunk: Uint8Array): void {
        const needed = length + chunk.length;
        if (needed > buffer.length) {
            const larger = new Uint8Array(Math.max(needed, buffer.length * 2));
            larger.set(buffer.subarray(0, length));
            buffer = larger;
        }

        buffer.set(chunk, length);
        length = needed;
    }

    return {
        feed(chunk) {
            if (failure !== undefined) throw failure;
            const messages: AwsEventStreamMessageType[] = [];
            let start = 0;
            try {
                append(toBytes(chunk));
                for (;;) {
                    const bytes = buffer.subarray(start, length);
                    const size = readMessageSize(bytes, maximumMessageSize);
                    if (size === undefined || size > bytes.length) break;
                    messages.push(readMessage(bytes.subarray(0, size)));
                    start += size;
                }
            } catch (error) {
                failure = error;
                buffer = new Uint8Array(0);
                length = 0;
                throw error;
            }

            if (start > 0) {
                buffer.copyWithin(0, start, length);
                length -= start;
            }

            return messages;
        },
        flush() {
            if (failure !== undefined) throw failure;
            if (length === 0) return;

            throw createArgumentError(
                functionName,
                "the stream",
                "complete messages",
                `${length} bytes of a message that was cut short`,
            );
        },
        reset() {
            buffer = new Uint8Array(0);
            length = 0;
            failure = undefined;
        },
    };
}

/**
 * Gives the bytes of a piece. A WebSocket or another untyped source hands
 * over what `set` would skip without an error, such as an `ArrayBuffer`.
 */
function toBytes(chunk: unknown): Uint8Array {
    if (ArrayBuffer.isView(chunk)) {
        return new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength);
    }

    const kind = Object.prototype.toString.call(chunk).slice(8, -1);
    if (kind === "ArrayBuffer") return new Uint8Array(chunk as ArrayBuffer);

    throw createArgumentError(
        functionName,
        "chunk",
        "a Uint8Array, an ArrayBuffer or a view of one",
        kind,
    );
}

/**
 * Gives the length of the message the bytes start with, once its prelude has
 * arrived and is sound.
 */
function readMessageSize(
    bytes: Uint8Array,
    maximumMessageSize: number,
): number | undefined {
    if (bytes.length < preludeLength) return undefined;
    const view = new DataView(bytes.buffer, bytes.byteOffset, preludeLength);
    const size = view.getUint32(0);
    if (getCrc32(bytes.subarray(0, 8)) !== view.getUint32(8)) {
        throw createStreamError("a prelude that does not match its checksum");
    }

    if (size < shortestMessage || view.getUint32(4) > size - shortestMessage) {
        throw createStreamError("lengths that do not fit each other");
    }

    if (size > maximumMessageSize) {
        throw createArgumentError(
            functionName,
            "maximumMessageSize",
            `at least the ${size} bytes of the next message`,
            String(maximumMessageSize),
        );
    }

    return size;
}

/** Reads one whole message whose prelude has been checked. */
function readMessage(bytes: Uint8Array): AwsEventStreamMessageType {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const end = bytes.length - 4;
    if (getCrc32(bytes.subarray(0, end)) !== view.getUint32(end)) {
        throw createStreamError("a message that does not match its checksum");
    }

    const headersEnd = preludeLength + view.getUint32(4);

    return {
        headers: readHeaders(bytes.subarray(preludeLength, headersEnd)),
        payload: bytes.slice(headersEnd, end),
    };
}

/** Reads the headers: each a name, a type and a value. */
function readHeaders(
    bytes: Uint8Array,
): Record<string, AwsEventStreamHeaderValueType> {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    let position = 0;

    /** Moves past the next bytes and gives where they start. */
    function skip(count: number): number {
        const start = position;
        position += count;
        if (position > bytes.length) {
            throw createStreamError("a header that runs past the headers");
        }

        return start;
    }

    /** Reads the next bytes. */
    function take(count: number): Uint8Array {
        const start = skip(count);

        return bytes.slice(start, position);
    }

    /** Reads the next bytes as UTF-8. */
    function readText(count: number): string {
        const textBytes = take(count);
        try {
            return decoder.decode(textBytes);
        } catch {
            throw createStreamError("header text that is not UTF-8");
        }
    }

    /** Reads a value of one of the ten types. */
    function readValue(type: number): AwsEventStreamHeaderValueType {
        switch (type) {
            case 0:
                return true;
            case 1:
                return false;
            case 2:
                return view.getInt8(skip(1));
            case 3:
                return view.getInt16(skip(2));
            case 4:
                return view.getInt32(skip(4));
            case 5:
                return view.getBigInt64(skip(8));
            case 6:
                return take(view.getUint16(skip(2)));
            case 7:
                return readText(view.getUint16(skip(2)));
            case 8:
                return new Date(Number(view.getBigInt64(skip(8))));
            case 9:
                return formatUuid(take(16));
            default:
                throw createStreamError("a header of an unknown type");
        }
    }

    const headers: [string, AwsEventStreamHeaderValueType][] = [];
    while (position < bytes.length) {
        const name = readText(view.getUint8(skip(1)));
        headers.push([name, readValue(view.getUint8(skip(1)))]);
    }

    return Object.fromEntries(headers);
}

/** Writes 16 bytes as a UUID. */
function formatUuid(bytes: Uint8Array): string {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"))
        .join("")
        .replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

/** Builds the error of bytes that are not an event stream. */
function createStreamError(received: string): RangeError {
    return createArgumentError(
        functionName,
        "chunk",
        "bytes of an event stream",
        received,
    );
}
