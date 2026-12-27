import type { JsonErrorType } from "../find-json-error/find-json-error.type.js";

/** The arguments of `parseJsonArrayStream`. */
export type ParseJsonArrayStreamArgumentsType = {
    /**
     * Chunks of text or of UTF-8 bytes, such as a `fetch` body or a Node file
     * stream.
     */
    source:
        | AsyncIterable<string | Uint8Array>
        | ReadableStream<string | Uint8Array>;
    /**
     * The JSON Pointer of the array whose items are wanted, such as `/items`.
     *
     * @defaultValue "", the whole document
     */
    pointer?: string;
    /**
     * Called once when the items end early: the text is not JSON, it is cut off,
     * no array is at `pointer`, `pointer` is not a JSON Pointer (the place is
     * then offset 0), or an item nests too deep to parse. An error it throws
     * ends the loop with that error. A promise it returns is not awaited, and its
     * rejection is ignored.
     *
     * @defaultValue the loop just ends
     */
    onInvalidJson?: (error: JsonErrorType) => void;
};
