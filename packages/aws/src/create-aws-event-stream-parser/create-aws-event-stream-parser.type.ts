/** The arguments of `createAwsEventStreamParser`. */
export type CreateAwsEventStreamParserArgumentsType = {
    /**
     * The most bytes one message may take, its lengths and checksums
     * included. A number above 0, or `Infinity` for no limit.
     *
     * @defaultValue 25165824 (24 MiB)
     */
    maximumMessageSize?: number;
};

/**
 * The value of a header, by its type on the wire: booleans; 8, 16 and 32-bit
 * integers as `number`; 64-bit integers as `bigint`; byte arrays as
 * `Uint8Array`; strings and UUIDs as `string`; timestamps as `Date`.
 */
export type AwsEventStreamHeaderValueType =
    boolean | number | bigint | string | Uint8Array | Date;

/** One message of an event stream. */
export type AwsEventStreamMessageType = {
    /**
     * The headers by name, such as `:message-type`, `:event-type` and
     * `:content-type`. The last of two headers with one name stays.
     */
    headers: Record<string, AwsEventStreamHeaderValueType>;
    /** The body of the message as bytes. */
    payload: Uint8Array;
};

/** A parser of an event stream that is fed piece by piece. */
export type AwsEventStreamParserType = {
    /**
     * Reads the next piece and returns the messages it finished. A piece may
     * end anywhere. It is copied, not kept.
     */
    feed(chunk: ArrayBuffer | ArrayBufferView): AwsEventStreamMessageType[];
    /**
     * Says that the input has ended, and throws a `RangeError` when it ended
     * inside a message.
     */
    flush(): void;
    /** Forgets every unread byte and error, to read another stream. */
    reset(): void;
};
