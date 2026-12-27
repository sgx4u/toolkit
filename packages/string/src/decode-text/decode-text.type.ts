/** The arguments of `decodeText`. */
export type DecodeTextArgumentsType = {
    /** The bytes of the text, such as an uploaded CSV file. */
    bytes: Uint8Array | ArrayBuffer;
    /**
     * The encoding of bytes that have no byte order mark and are not UTF-8,
     * as a label that `TextDecoder` knows, such as `"shift_jis"`.
     *
     * @defaultValue "windows-1252"
     */
    fallbackEncoding?: string;
};
