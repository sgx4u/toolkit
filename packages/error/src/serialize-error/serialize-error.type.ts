/** An error as JSON-safe data. */
export type SerializedErrorType = {
    /** The name of the error, such as `TypeError`. */
    name: string;
    /** The message of the error. */
    message: string;
    /** The stack, only when it was asked for. */
    stack?: string;
    /** The `code` of the error, when it has a text or number one. */
    code?: string | number;
    /** The cause, serialized in the same way. */
    cause?: unknown;
    /** The errors of an `AggregateError`, each serialized. */
    errors?: unknown;
    /** The other properties of the error, such as `details` or `status`. */
    [key: string]: unknown;
};

/** The settings of `serializeError`. */
export type SerializeErrorOptionsType = {
    /**
     * Whether the stack of each error is kept, and the `stack`, `stackTrace`
     * and `componentStack` of any object, in any case and with `-` or `_`. A
     * stack names files of the server, so leave it out of an answer to a client.
     *
     * @defaultValue `false`
     */
    includeStack?: boolean;
    /**
     * How many levels below the error are kept, from 0 to 500. A cause and
     * each aggregated error are one level below their error.
     *
     * @defaultValue `10`
     */
    maximumDepth?: number;
};
