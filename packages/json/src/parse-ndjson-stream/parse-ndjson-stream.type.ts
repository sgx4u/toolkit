/** The arguments of `parseNdjsonStream`. */
export type ParseNdjsonStreamArgumentsType = {
    /**
     * Chunks of text or of UTF-8 bytes, such as a `fetch` body or a Node file
     * stream.
     */
    source:
        | AsyncIterable<string | Uint8Array>
        | ReadableStream<string | Uint8Array>;
    /**
     * Called for each line that is not JSON, with its 1-based number. An error
     * it throws ends the loop with that error and cancels the source. A promise it
     * returns is not awaited, and its rejection is ignored.
     *
     * @defaultValue the line is skipped
     */
    onInvalidLine?: (line: string, lineNumber: number) => void;
};
