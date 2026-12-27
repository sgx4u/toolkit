/** Arguments of `saveFile`. */
export type SaveFileArgumentsType = {
    /**
     * What is in the file. Text is written as UTF-8. Bytes in shared memory (a
     * `SharedArrayBuffer`) must be copied first, as with `bytes.slice()`.
     */
    data: Blob | BufferSource | Uint8Array | string;
    /** The name the file gets, with its extension, such as `"orders.csv"`. */
    name: string;
    /**
     * The media type, such as `"text/csv"`.
     *
     * @defaultValue The type of a `Blob`, else `"application/octet-stream"`.
     */
    mimeType?: string;
};
