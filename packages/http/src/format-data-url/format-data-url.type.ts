/** Arguments of `formatDataUrl`. */
export type FormatDataUrlArgumentsType = {
    /** Text, written as UTF-8, or bytes. */
    data: string | Uint8Array | ArrayBuffer;
    /**
     * The type, with its parameters, such as `image/svg+xml`. It holds no
     * comma, `#` or control character.
     *
     * @defaultValue "text/plain;charset=utf-8" for text and
     * "application/octet-stream" for bytes
     */
    mediaType?: string;
    /**
     * How the data is written. `percent` keeps SVG and plain text readable.
     *
     * @defaultValue "base64"
     */
    encoding?: "base64" | "percent";
};
