/**
 * Whether a request body can be read only once: a `ReadableStream`, or an
 * async iterable such as a file stream of Node.
 *
 * @example
 * isStreamBody(new ReadableStream()) // true
 * isStreamBody("text") // false
 */
export function isStreamBody(body: unknown): boolean {
    return (
        typeof body === "object" &&
        body !== null &&
        // In some browsers a `ReadableStream` is not iterable.
        (body instanceof ReadableStream || Symbol.asyncIterator in body)
    );
}
