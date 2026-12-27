/** The bytes of a body: whole, or in chunks. */
export type MultipartBytesType =
    | Uint8Array
    | ReadableStream<Uint8Array>
    | AsyncIterable<Uint8Array>
    | Iterable<Uint8Array>;

/** Headers as a `Headers` object or as a plain record, such as Node's. */
export type MultipartHeadersType =
    | { get: (name: string) => string | null }
    | Readonly<Record<string, string | readonly string[] | undefined>>;

/**
 * A message with its headers: a Node `IncomingMessage`, a `Request` or a
 * `Response`.
 */
export type MultipartMessageType = { headers: MultipartHeadersType } & (
    | AsyncIterable<Uint8Array>
    | { body: MultipartBytesType | null; bodyUsed?: boolean }
);

/** The limits of `readMultipart`. Each may be reached, not passed. */
export type MultipartLimitsType = {
    /**
     * The most bytes of one file. `maximumTotalSize` applies as well.
     *
     * @defaultValue `Infinity`
     */
    maximumFileSize?: number;
    /**
     * The most bytes of one field.
     *
     * @defaultValue `1048576`
     */
    maximumFieldSize?: number;
    /**
     * The most bytes of the whole body, with its delimiters and headers.
     *
     * @defaultValue `104857600`
     */
    maximumTotalSize?: number;
    /**
     * The most parts: fields and files, also a skipped empty file input.
     *
     * @defaultValue `1000`
     */
    maximumParts?: number;
    /**
     * The most bytes of the headers of one part: its header lines with their
     * line ends, and any spaces after the delimiter before them.
     *
     * @defaultValue `16384`
     */
    maximumHeaderSize?: number;
};

/** The arguments of `readMultipart`. */
export type ReadMultipartArgumentsType = MultipartLimitsType & {
    /** Ends the reading: the loop and an open file stream reject with its reason. */
    signal?: AbortSignal;
} & (
        | {
              /** A request or a response, whose headers give the content type. */
              source: MultipartMessageType;
              contentType?: undefined;
          }
        | {
              /** The bytes of the body. */
              source: MultipartBytesType;
              /** The `Content-Type` value, with its `boundary`. */
              contentType: string;
          }
    );

/** A part that is not a file, such as a text input. */
export type MultipartFieldType = {
    type: "field";
    /** The name of the field. */
    name: string;
    /** The whole text, decoded by the part's `charset`, else as UTF-8. */
    value: string;
    /** The type of the part without parameters, lowercased. */
    mimeType: string;
    /** The headers of the part, names lowercased. */
    headers: Record<string, string>;
};

/** A part that is a file. */
export type MultipartFileType = {
    type: "file";
    /** The name of the field. */
    name: string;
    /**
     * The file name as sent, or `""` when the part has none. It comes from the
     * sender: never use it as a path.
     */
    filename: string;
    /** The type the sender claims, without parameters, lowercased. */
    mimeType: string;
    /** The headers of the part, names lowercased. */
    headers: Record<string, string>;
    /** The content. Read it before the next part is asked for. */
    stream: ReadableStream<Uint8Array>;
};

/** One part of a form, in the order of the body. */
export type MultipartPartType = MultipartFieldType | MultipartFileType;
