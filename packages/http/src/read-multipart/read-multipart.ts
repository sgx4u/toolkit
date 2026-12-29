import { onAbort, raceWithSignal, toAsyncIterable } from "@sgx4u/async";
import { parseContentDisposition } from "../parse-content-disposition/parse-content-disposition.js";
import { parseContentType } from "../parse-content-type/parse-content-type.js";
import { MultipartError } from "../multipart-error/multipart-error.js";
import { assertNotNegative } from "../utils/assert-number.util.js";
import { destroySource } from "../utils/destroy-source.util.js";
import { createHeaderReader } from "../utils/header-source.util.js";
import type {
    MultipartBytesType,
    MultipartHeadersType,
    MultipartLimitsType,
    MultipartPartType,
    ReadMultipartArgumentsType,
} from "./read-multipart.type.js";

const carriageReturn = 13;
const lineFeed = 10;
const space = 32;
const tab = 9;
const hyphen = 45;

/** The bytes of a source, as they are iterated. */
type ChunksType = ReadableStream<Uint8Array> | AsyncIterable<Uint8Array>;

/** The part of a Node request that reads it, as `readMultipart` calls it. */
type ServerRequestType = {
    readonly readableEnded: boolean;
    readonly destroyed: boolean;
    readonly errored?: Error | null;
    on(event: string, listener: (value: never) => void): unknown;
    off(event: string, listener: (value: never) => void): unknown;
    pause(): unknown;
    resume(): unknown;
};

/** What is at, or after, the start of the unread bytes. */
type SearchType =
    | {
          /** A whole delimiter line starts at `index` and ends at `end`. */
          isFound: true;
          index: number;
          end: number;
          padding: number;
          isLast: boolean;
      }
    | {
          /**
           * The first `index` bytes are content; whether a delimiter starts
           * there takes more bytes.
           */
          isFound: false;
          index: number;
          padding: number;
      };

/** What the headers of a part say about it. */
type PartHeadType = {
    name: string;
    filename: string | undefined;
    isFile: boolean;
    mimeType: string;
    charset: string;
    headers: Record<string, string>;
};

/**
 * Reads a `multipart/form-data` body part by part, as it arrives.
 *
 * Fields and files come in the order of the body, and a repeated name gives a
 * part each time. A field holds its whole text. A file holds a stream, which
 * reads the source only when it is asked for bytes. Read it before the next
 * part is asked for: what is left of it is then skipped and its stream fails.
 * Cancelling a stream skips the rest of the file. A part is a file when it has
 * a `filename` or its `Content-Type` is `application/octet-stream`. The empty
 * file that a browser sends for a file input with nothing chosen is left out,
 * but counts as a part.
 *
 * `source` is a `Request`, a `Response`, a Node request, or the bytes with
 * `contentType`. A body error fails the loop and the open stream, so remove a
 * partly saved file. Leaving the loop, an error or an abort closes the source
 * without waiting for it to finish closing: a stream is cancelled, a Node
 * stream destroyed. A Node server request is only left unread, so that it can
 * still be answered; a client that is still sending gets the answer reliably
 * only after the rest of the request is read, as with `request.resume()` and
 * `finished(request)`. After an abort, answer at once. An async iterable that
 * is not a stream may close only after a read that is under way. A
 * `content-type` error leaves the source untouched. `return()` while the next
 * part is awaited waits for the source, as with any async generator, so end a
 * stalled reading with `signal`.
 *
 * Lines must end with CRLF. A part header is read as UTF-8. In a name, `\"` is
 * `"`, `\\` is `\`, and `%22`, `%0D` and `%0A` are decoded, as curl and
 * browsers write them, so a name in which those three were typed reads as the
 * characters. A readable `filename*` wins over `filename`. Paths are kept:
 * never use `filename` as a path. `toFilename` of `@sgx4u/string`
 * makes a safe one, and `detectFileType` of `@sgx4u/file` tells the
 * real type.
 *
 * @returns An async generator of the parts.
 * @throws As a rejection of the loop or of a file stream, a
 * {@link MultipartError} for a body that is too large, of another content
 * type, badly formed or cut off, the reason of `signal`, or the error of the
 * source. As a rejection of the loop, a `RangeError` when a limit is negative
 * or `NaN`, a `Request`, `Response` or Node stream source was already read, a
 * source is locked, or a chunk is a string.
 * As a rejection of a file stream, a `RangeError` when it was not read before
 * the next part was asked for, or the loop was left.
 * @example
 * const form = new FormData();
 * form.append("title", "Hello");
 * form.append("photo", new File(["abc"], 'my "cat".txt', { type: "text/plain" }));
 * for await (const part of readMultipart({ source: new Response(form) })) {
 *     if (part.type === "field") part.value; // "Hello"
 *     else {
 *         part.filename; // 'my "cat".txt'
 *         await new Response(part.stream).text(); // "abc"
 *     }
 * }
 * @see {@link MultipartError} What a body error is.
 */
export async function* readMultipart(
    arguments_: ReadMultipartArgumentsType,
): AsyncGenerator<MultipartPartType, void, undefined> {
    const limits = readLimits(arguments_);
    const { signal } = arguments_;
    const { chunks, release, boundary, length } = openSource(arguments_);
    const body = createBodyReader({
        chunks,
        release,
        boundary,
        limits,
        signal,
    });
    let file: ReturnType<typeof createFileStream> | undefined;
    const stopListening = onAbort({
        signal,
        /** Ends the open file stream and the source with the reason of an abort. */
        listener: (reason) => {
            file?.fail(reason);
            body.close(reason);
        },
    });

    try {
        signal?.throwIfAborted();
        if (length > limits.maximumTotalSize) {
            throw tooLarge("maximumTotalSize", limits.maximumTotalSize);
        }

        await body.skipContent();

        let parts = 0;
        while (!body.isLast()) {
            parts += 1;
            if (parts > limits.maximumParts) {
                throw tooLarge("maximumParts", limits.maximumParts);
            }

            const head = readPartHead(await body.readHeaderBlock());
            const { name, filename, mimeType, headers } = head;

            if (!head.isFile) {
                body.startContent(name, "maximumFieldSize");
                const value = await readText(body, head.charset);
                yield { type: "field", name, value, mimeType, headers };
            } else {
                body.startContent(name, "maximumFileSize");
                // Only a part that may be an empty file input is read early.
                let first =
                    filename === "" ? await body.readPiece() : undefined;
                if (filename === "" && first === undefined) continue;

                file = createFileStream(async () => {
                    const piece = first ?? (await body.readPiece());
                    first = undefined;

                    return piece;
                }, body.fail);
                yield {
                    type: "file",
                    name,
                    filename: filename ?? "",
                    mimeType,
                    headers,
                    stream: file.stream,
                };
                await file.finish();
                body.throwFailure();
                await body.skipContent();
            }

            // The rest of the body may be buffered, so no read would notice.
            signal?.throwIfAborted();
        }

        await body.skipEpilogue();
    } finally {
        stopListening();
        file?.fail(unreadError());
        body.close();
    }
}

/** The limits with their defaults, each checked. */
function readLimits({
    maximumFileSize = Infinity,
    maximumFieldSize = 1024 * 1024,
    maximumTotalSize = 100 * 1024 * 1024,
    maximumParts = 1000,
    maximumHeaderSize = 16 * 1024,
}: MultipartLimitsType): Required<MultipartLimitsType> {
    const limits = {
        maximumFileSize,
        maximumFieldSize,
        maximumTotalSize,
        maximumParts,
        maximumHeaderSize,
    };
    for (const [name, value] of Object.entries(limits)) {
        assertNotNegative({ functionName: "readMultipart", name, value });
    }

    return limits;
}

/**
 * Finds the bytes, the boundary and the declared length of a source, without
 * reading it.
 */
function openSource({ source, contentType }: ReadMultipartArgumentsType): {
    chunks: ChunksType | Iterable<Uint8Array>;
    release: (() => void) | undefined;
    boundary: string;
    length: number;
} {
    // A Node request can have a `body` too, set by a framework, so what can be
    // iterated is read itself.
    const isBytes =
        ArrayBuffer.isView(source) ||
        "getReader" in source ||
        Symbol.asyncIterator in source ||
        !("body" in source);
    const bytes = (isBytes ? source : source.body) as MultipartBytesType | null;
    const headers =
        "headers" in source
            ? (source.headers as MultipartHeadersType)
            : undefined;

    const isUsed =
        ("bodyUsed" in source && source.bodyUsed === true) ||
        ("readableDidRead" in source && source.readableDidRead === true);
    const isLocked = bytes !== null && "locked" in bytes && bytes.locked;
    if (isUsed || isLocked) {
        throw new RangeError(
            `readMultipart: source must be unread and unlocked, received a ${isUsed ? "used" : "locked"} one`,
        );
    }

    const readHeader = createHeaderReader(headers ?? {});
    const type = parseContentType(
        contentType ?? readHeader("content-type") ?? "",
    );
    const boundary = type?.boundary ?? "";
    if (
        type?.mediaType !== "multipart/form-data" ||
        boundary.length < 1 ||
        boundary.length > 70
    ) {
        throw new MultipartError(
            "The content type is not multipart/form-data with a boundary of 1 to 70 characters",
            { details: { reason: "content-type" } },
        );
    }

    const length = readHeader("content-length");

    return {
        ...openBytes(bytes),
        boundary,
        length: length && /^\d+$/.test(length) ? Number(length) : 0,
    };
}

/**
 * The bytes of a source as something to iterate, and what lets go of it at
 * once: `return` of an iterator can wait behind a read that is under way.
 */
function openBytes(bytes: MultipartBytesType | null): {
    chunks: ChunksType | Iterable<Uint8Array>;
    release: (() => void) | undefined;
} {
    if (bytes === null) return { chunks: [], release: undefined };
    if (ArrayBuffer.isView(bytes)) {
        return { chunks: [bytes], release: undefined };
    }

    return isServerRequest(bytes)
        ? readRequest(bytes)
        : { chunks: bytes, release: () => destroySource(bytes) };
}

/** Whether a source is the request a Node server received, by its shape. */
function isServerRequest(source: object): source is ServerRequestType {
    return (
        "method" in source &&
        typeof source.method === "string" &&
        "pause" in source &&
        typeof source.pause === "function"
    );
}

/**
 * Reads a Node server request so that it can be let go of at any time: paused,
 * not destroyed, so that it can be drained and answered. Its own iterator holds
 * it until a read that is under way ends.
 */
function readRequest(request: ServerRequestType): {
    chunks: AsyncIterable<Uint8Array>;
    release: () => void;
} {
    /** Ends the read that is under way, if there is one. */
    let endRead = (): void => undefined;
    // A release can come before the read it ends, which must then not start.
    let isReleased = false;

    /** Gives the next chunk of the request, resuming it until one arrives. */
    function next(): Promise<IteratorResult<Uint8Array, undefined>> {
        return new Promise((resolve, reject) => {
            if (isReleased || request.readableEnded) {
                resolve({ done: true, value: undefined });
                return;
            }

            /** The error of a request that closed before its end. */
            const cutOff = (): Error =>
                request.errored ??
                new Error("readMultipart: source closed before its end");
            if (request.destroyed) {
                reject(cutOff());
                return;
            }

            /** Takes the listeners off and pauses the request until the next read. */
            const stop = (): void => {
                endRead = () => undefined;
                request.off("data", onData);
                request.off("end", onEnd);
                request.off("error", onError);
                request.off("close", onClose);
                request.pause();
            };
            /** Resolves with the chunk that arrived. */
            const onData = (value: Uint8Array): void => {
                stop();
                resolve({ done: false, value });
            };
            /** Resolves as the end of the request, also when it is let go of. */
            const onEnd = (): void => {
                stop();
                resolve({ done: true, value: undefined });
            };
            /** Rejects with the error of the request. */
            const onError = (error: Error): void => {
                stop();
                reject(error);
            };
            /** Rejects because the request closed with no end or error first. */
            const onClose = (): void => {
                stop();
                reject(cutOff());
            };
            endRead = onEnd;
            request.on("data", onData);
            request.on("end", onEnd);
            request.on("error", onError);
            request.on("close", onClose);
            request.resume();
        });
    }

    return {
        chunks: {
            /** Gives the one iterator that reads the request. */
            [Symbol.asyncIterator]() {
                // Stays: an error between two reads must not go unhandled, and
                // Node reports a lost connection only to a listener.
                request.on("error", () => undefined);

                return { next };
            },
        },
        /** Ends the read that is under way, and lets no other start. */
        release() {
            isReleased = true;
            endRead();
        },
    };
}

/** Reads a body delimiter by delimiter, counting what the limits bound. */
function createBodyReader({
    chunks,
    release,
    boundary,
    limits,
    signal,
}: {
    chunks: ChunksType | Iterable<Uint8Array>;
    release: (() => void) | undefined;
    boundary: string;
    limits: Required<MultipartLimitsType>;
    signal: AbortSignal | undefined;
}) {
    const source = toAsyncIterable<Uint8Array>(chunks);
    const delimiter = new TextEncoder().encode(`\r\n--${boundary}`);
    const buffer = createByteBuffer();
    // With a line end before it, the first delimiter is found as all others.
    buffer.append(Uint8Array.of(carriageReturn, lineFeed));
    let total = 0;
    let isInContent = true;
    let isLast = false;
    let padding = 0;
    let checkedPadding = 0;
    let part: {
        name: string;
        limit: "maximumFileSize" | "maximumFieldSize";
        size: number;
    } | null = null;
    let failure: { error: unknown } | undefined;
    // Aborted on close, which ends the wait for a read that is under way.
    const closed = new AbortController();

    /** Adds the next chunk to the buffer, or tells that there is none. */
    async function readMore(): Promise<boolean> {
        signal?.throwIfAborted();
        const step = await raceWithSignal({
            promise: source.next(),
            signal: closed.signal,
        });
        // A source that was closed by the abort ends, which is not its end.
        signal?.throwIfAborted();
        if (step.done === true) return false;

        const chunk = step.value;
        if (typeof chunk === "string") {
            throw new RangeError(
                "readMultipart: source must give Uint8Array chunks, received a string",
            );
        }

        total += chunk.byteLength;
        if (total > limits.maximumTotalSize) {
            throw tooLarge(
                "maximumTotalSize",
                limits.maximumTotalSize,
                part?.name,
            );
        }

        buffer.append(chunk);

        return true;
    }

    /**
     * The next bytes before a delimiter, or `undefined` once the delimiter is
     * consumed. The bytes stay as they are only until they are copied.
     */
    async function readContent(): Promise<Uint8Array | undefined> {
        for (;;) {
            const view = buffer.view();
            const found = findDelimiter({
                bytes: view,
                delimiter,
                checkedPadding,
                maximumPadding: limits.maximumHeaderSize,
            });
            checkedPadding = 0;
            if (found.padding > limits.maximumHeaderSize) {
                throw tooLarge("maximumHeaderSize", limits.maximumHeaderSize);
            }
            if (found.index > 0) {
                buffer.drop(found.index);
                if (!found.isFound) checkedPadding = found.padding;

                return view.subarray(0, found.index);
            }
            if (found.isFound) {
                buffer.drop(found.end);
                padding = found.padding;
                isLast = found.isLast;
                isInContent = false;

                return undefined;
            }

            checkedPadding = found.padding;
            if (!(await readMore())) throw incomplete();
        }
    }

    /** `readContent` for the current part, which counts against its limit. */
    async function readPiece(): Promise<Uint8Array | undefined> {
        if (!isInContent) return undefined;
        const piece = await readContent();
        if (piece && part) {
            part.size += piece.length;
            if (part.size > limits[part.limit]) {
                throw tooLarge(part.limit, limits[part.limit], part.name);
            }
        }

        return piece;
    }

    /**
     * Ends the reading of the source, once. It is not waited for: a cancel of
     * one branch of a teed stream, such as the body of a cloned request,
     * settles only when the other branch is cancelled too.
     */
    function close(reason?: unknown): void {
        if (closed.signal.aborted) return;
        closed.abort(reason);
        source.return?.().catch(() => undefined);
        release?.();
    }

    return {
        readPiece,
        close,
        /** Whether the closing delimiter has been read. */
        isLast: () => isLast,
        /** Keeps an error of a file stream for the loop, and ends the source. */
        fail(error: unknown): void {
            failure = { error };
            close();
        },
        /** Throws what a file stream failed with. */
        throwFailure(): void {
            if (failure) throw failure.error;
        },
        /** Sets whose content comes next. */
        startContent(
            name: string,
            limit: "maximumFileSize" | "maximumFieldSize",
        ): void {
            part = { name, limit, size: 0 };
        },
        /** Reads over what is left up to the next delimiter. */
        async skipContent(): Promise<void> {
            while ((await readPiece()) !== undefined);
        },
        /** The header lines that follow a delimiter, up to the empty line. */
        async readHeaderBlock(): Promise<Uint8Array> {
            part = null;
            let from = 0;
            for (;;) {
                const view = buffer.view();
                const end = findEmptyLine(view, from);
                // Without the end, all but a last CR belongs to the headers.
                const size = (end === -1 ? view.length - 1 : end) + padding;
                if (size > limits.maximumHeaderSize) {
                    throw tooLarge(
                        "maximumHeaderSize",
                        limits.maximumHeaderSize,
                    );
                }
                if (end !== -1) {
                    buffer.drop(end + 2);
                    isInContent = true;

                    return view.subarray(0, end);
                }

                from = Math.max(0, view.length - 1);
                if (!(await readMore())) throw incomplete();
            }
        },
        /** Reads what follows the closing delimiter, which counts too. */
        async skipEpilogue(): Promise<void> {
            part = null;
            do {
                buffer.drop(buffer.view().length);
            } while (await readMore());
        },
    };
}

/**
 * Bytes that are added at the end and dropped from the start. Bytes once added
 * are never written over, so a view of them stays right.
 */
function createByteBuffer() {
    let data = new Uint8Array(0);
    let start = 0;
    let end = 0;

    return {
        /** The bytes that are not dropped yet, not copied. */
        view: (): Uint8Array => data.subarray(start, end),
        /** Adds a copy of `bytes`. */
        append(bytes: Uint8Array): void {
            if (end + bytes.length > data.length) {
                const kept = end - start;
                // At least double what is kept, so that small chunks stay linear.
                const next = new Uint8Array(
                    Math.max(1024, 2 * kept, kept + bytes.length),
                );
                next.set(data.subarray(start, end));
                data = next;
                start = 0;
                end = kept;
            }

            data.set(bytes, end);
            end += bytes.length;
        },
        /** Forgets the first `count` bytes. */
        drop(count: number): void {
            start += count;
        },
    };
}

/**
 * Finds the first delimiter line, or the place where one may begin.
 * `checkedPadding` is how many spaces after a delimiter at the start are known.
 * More than `maximumPadding` spaces stop the search, whatever follows them.
 */
function findDelimiter({
    bytes,
    delimiter,
    checkedPadding,
    maximumPadding,
}: {
    bytes: Uint8Array;
    delimiter: Uint8Array;
    checkedPadding: number;
    maximumPadding: number;
}): SearchType {
    for (
        let index = bytes.indexOf(carriageReturn);
        index !== -1;
        index = bytes.indexOf(carriageReturn, index + 1)
    ) {
        const length = Math.min(delimiter.length, bytes.length - index);
        let matched = 1;
        while (
            matched < length &&
            bytes[index + matched] === delimiter[matched]
        ) {
            matched += 1;
        }

        if (matched < length) continue;
        const partial = { isFound: false, index, padding: 0 } as const;
        if (length < delimiter.length) return partial;

        const after = index + delimiter.length;
        if (bytes[after] === hyphen) {
            if (after + 1 === bytes.length) return partial;
            if (bytes[after + 1] !== hyphen) continue;

            return {
                isFound: true,
                index,
                end: after + 2,
                padding: 0,
                isLast: true,
            };
        }

        let end = after + (index === 0 ? checkedPadding : 0);
        while (bytes[end] === space || bytes[end] === tab) end += 1;
        const padding = end - after;
        const isCut =
            end === bytes.length ||
            (bytes[end] === carriageReturn && end + 1 === bytes.length);
        if (isCut || padding > maximumPadding) {
            return { isFound: false, index, padding };
        }
        if (bytes[end] === carriageReturn && bytes[end + 1] === lineFeed) {
            return {
                isFound: true,
                index,
                end: end + 2,
                padding,
                isLast: false,
            };
        }
    }

    return { isFound: false, index: bytes.length, padding: 0 };
}

/** The error for a body that ends too soon. */
function incomplete(): Error {
    return new MultipartError(
        "The multipart body ended before its closing delimiter",
        { details: { reason: "incomplete" } },
    );
}

/** Where the empty line that ends a header block starts, or -1. */
function findEmptyLine(bytes: Uint8Array, from: number): number {
    for (
        let index = bytes.indexOf(carriageReturn, from);
        index !== -1;
        index = bytes.indexOf(carriageReturn, index + 1)
    ) {
        const isAtLineStart =
            index === 0 ||
            (bytes[index - 2] === carriageReturn &&
                bytes[index - 1] === lineFeed);
        if (isAtLineStart && bytes[index + 1] === lineFeed) return index;
    }

    return -1;
}

/** The stream of a file, which reads a piece only when it is asked for one. */
function createFileStream(
    read: () => Promise<Uint8Array | undefined>,
    onError: (error: unknown) => void,
) {
    let controller: ReadableStreamDefaultController<Uint8Array>;
    let isOpen = true;
    let isFinishing = false;
    let pending = Promise.resolve();

    /** Gives the stream one piece, or closes it. */
    async function pullPiece(): Promise<void> {
        try {
            const piece = await read();
            if (!isOpen) return;
            if (piece === undefined) {
                isOpen = false;
                controller.close();
            } else {
                controller.enqueue(piece.slice());
            }
        } catch (error) {
            // After a cancel nobody reads, and the loop has to know.
            onError(error);
            fail(error);
        }
    }

    /** Fails the stream, when it has not ended. */
    function fail(reason: unknown): void {
        if (!isOpen) return;
        isOpen = false;
        controller.error(reason);
    }

    const stream = new ReadableStream<Uint8Array>(
        {
            /** Keeps the controller, to close or fail the stream later. */
            start(given) {
                controller = given;
            },
            /** Reads one piece, unless the next part has been asked for. */
            pull() {
                if (!isFinishing) pending = pullPiece();

                return pending;
            },
            /** Stops giving pieces; the reader skips the rest of the file. */
            cancel() {
                isOpen = false;
            },
        },
        // Nothing is read before it is asked for.
        { highWaterMark: 0 },
    );

    return {
        stream,
        fail,
        /** Waits for a read that is under way, then fails an unread stream. */
        async finish(): Promise<void> {
            isFinishing = true;
            await pending;
            fail(unreadError());
        },
    };
}

/** The error for a crossed limit. */
function tooLarge(
    limit: keyof MultipartLimitsType,
    maximum: number,
    name?: string,
): Error {
    return new MultipartError(
        `The multipart body is over ${limit}, which is ${maximum}`,
        {
            details: {
                reason: "too-large",
                limit,
                maximum,
                ...(name === undefined ? {} : { name }),
            },
        },
    );
}

/** What the header block of a part says, or a `malformed` error. */
function readPartHead(block: Uint8Array): PartHeadType {
    const headers = readHeaderLines(
        new TextDecoder("utf-8", { ignoreBOM: true }).decode(block),
    );
    const disposition = headers["content-disposition"] ?? "";
    const semicolon = disposition.indexOf(";");
    const parameters = readDispositionParameters(disposition);
    const name = parameters.get("name")?.value;
    if (
        semicolon === -1 ||
        disposition.slice(0, semicolon).trim().toLowerCase() !== "form-data" ||
        name === undefined
    ) {
        throw malformed(
            "A part has no Content-Disposition of form-data with a name",
        );
    }

    const encoding = headers["content-transfer-encoding"]?.toLowerCase();
    if (encoding && !["7bit", "8bit", "binary"].includes(encoding)) {
        throw malformed(
            "A part has a Content-Transfer-Encoding that is not read",
        );
    }

    const declared = headers["content-type"];
    const type = declared ? parseContentType(declared) : undefined;
    const extended = parameters.get("filename*");
    // RFC 7578 forbids `filename*`, but some senders write it.
    const decoded =
        extended &&
        parseContentDisposition(`form-data; filename*=${extended.written}`)
            ?.filename;
    // An empty `filename*` does not hide the name in `filename`.
    const filename = decoded || (parameters.get("filename")?.value ?? decoded);

    return {
        name,
        // An unreadable `filename*` on its own still makes the part a file.
        filename,
        isFile:
            filename !== undefined ||
            extended !== undefined ||
            type?.mediaType === "application/octet-stream",
        mimeType: declared
            ? (type?.mediaType ?? "application/octet-stream")
            : "text/plain",
        charset: type?.charset || "utf-8",
        headers,
    };
}

/** The header lines by lowercased name: folded lines joined, the first kept. */
function readHeaderLines(text: string): Record<string, string> {
    const lines: string[][] = [];
    for (const line of text.split("\r\n")) {
        if (line === "") continue;
        const previous = lines.at(-1);
        if (line.startsWith(" ") || line.startsWith("\t")) {
            if (!previous) throw malformed("A part header starts with a space");
            previous.push(line);
        } else {
            lines.push([line]);
        }
    }

    const headers = new Map<string, string>();
    for (const pieces of lines) {
        const line = pieces.join("");
        const colon = line.indexOf(":");
        if (colon < 1) throw malformed("A part header has no name and colon");
        const name = line.slice(0, colon).trim().toLowerCase();
        if (!headers.has(name)) {
            headers.set(name, line.slice(colon + 1).trim());
        }
    }

    // `fromEntries` makes `__proto__` an ordinary key.
    return Object.fromEntries(headers);
}

/**
 * The parameters of a `Content-Disposition`, the first of each name, with the
 * value as it reads and as it is written. `parseContentDisposition` removes
 * every backslash, which would change a Windows path. Text after a quoted
 * value, or a part without `=` after a bare one, is `malformed`: leaving it
 * out would cut a name.
 */
function readDispositionParameters(
    text: string,
): Map<string, { value: string; written: string }> {
    const parameters = new Map<string, { value: string; written: string }>();
    let start = text.indexOf(";") + 1;
    let index = start;
    let isBare = false;
    while (index <= text.length) {
        // The end of the text ends the last parameter.
        const character = text[index] ?? ";";
        if (character === ";") {
            // A `;` in a value without quotes ends it too early.
            if (isBare && text.slice(start, index).trim()) {
                throw cutValue();
            }

            start = index + 1;
            index = start;
            continue;
        }
        if (character !== "=") {
            index += 1;
            continue;
        }

        const name = text.slice(start, index).trim().toLowerCase();
        let from = index + 1;
        while (text[from] === " " || text[from] === "\t") from += 1;
        const quoted = text[from] === '"' ? readQuoted(text, from) : undefined;
        const semicolon = text.indexOf(";", quoted?.end ?? from);
        const end = semicolon === -1 ? text.length : semicolon;
        const written = text.slice(from, end).trim();
        isBare = !quoted;
        if (quoted && text.slice(quoted.end, end).trim()) throw cutValue();
        if (!parameters.has(name)) {
            parameters.set(name, {
                value: quoted?.value ?? written,
                written,
            });
        }

        start = end + 1;
        index = start;
    }

    return parameters;
}

/** The error for a value with more text than it can hold. */
function cutValue(): Error {
    return malformed(
        "A part header has text after a value that would be cut off",
    );
}

/**
 * Reads a quoted value as curl and browsers write one, or `malformed` when it
 * never closes.
 */
function readQuoted(
    text: string,
    from: number,
): { value: string; end: number } {
    // A browser writes a last `\` as it is, so `\"` before the next parameter
    // or the end closes the value.
    const closing = /[ \t]*(?:$|;[ \t]*(?:name|filename\*?)=)/iy;
    let value = "";
    for (let index = from + 1; index < text.length; index += 1) {
        const character = text[index]!;
        if (character === '"') {
            return {
                value: value.replace(/%(22|0D|0A)/g, (_escape, code: string) =>
                    String.fromCharCode(Number.parseInt(code, 16)),
                ),
                end: index + 1,
            };
        }

        const next = text[index + 1];
        closing.lastIndex = index + 2;
        if (
            character === "\\" &&
            (next === "\\" || (next === '"' && !closing.test(text)))
        ) {
            value += next;
            index += 1;
        } else {
            value += character;
        }
    }

    throw malformed("A part header has a quoted value that does not close");
}

/** The whole content of a field as text. */
async function readText(
    body: ReturnType<typeof createBodyReader>,
    charset: string,
): Promise<string> {
    let decoder: TextDecoder;
    try {
        // A byte order mark is part of what was typed.
        decoder = new TextDecoder(charset, { ignoreBOM: true });
    } catch {
        throw malformed("A field has a charset that is not known");
    }

    const content = createByteBuffer();
    for (
        let piece = await body.readPiece();
        piece !== undefined;
        piece = await body.readPiece()
    ) {
        content.append(piece);
    }

    return decoder.decode(content.view());
}

/** The error of a stream that was left unread. */
function unreadError(): RangeError {
    return new RangeError(
        "readMultipart: stream must be read before the next part is asked for",
    );
}

/** The error for a part that cannot be used. */
function malformed(message: string): Error {
    return new MultipartError(message, { details: { reason: "malformed" } });
}
