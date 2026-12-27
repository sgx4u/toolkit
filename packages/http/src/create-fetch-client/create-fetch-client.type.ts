import type { BuildUrlArgumentsType } from "../build-url/build-url.type.js";
import type {
    QueryArrayFormatType,
    QueryInputType,
} from "../format-query-string/format-query-string.type.js";
import type { BodyProgressType } from "../read-body-bytes/read-body-bytes.type.js";

/**
 * Settings of a client, which each call may set again. A setting that a call
 * passes as `undefined` keeps the client's value.
 */
export type FetchSettingsType = {
    /**
     * Request headers. The names of a call replace the same names of the
     * client, and `undefined` in an object removes a client header.
     */
    headers?:
        | Headers
        | readonly (readonly [string, string])[]
        | Readonly<Record<string, string | undefined>>;
    /**
     * Query parameters. A name of a call replaces the same name of the client,
     * and `undefined` leaves it out.
     */
    query?: QueryInputType;
    /**
     * How a list in `query` is written.
     *
     * @defaultValue "repeat"
     */
    arrayFormat?: QueryArrayFormatType;
    /** Writes a nested object of `query` as `a[b]=1`. */
    nested?: "bracket";
    /**
     * The most milliseconds for one try: its hooks, the request and the body.
     * A send that a hook asks for with `"retry"` gets this time again. Above 0;
     * `Infinity` sets no limit of your own.
     *
     * @defaultValue 30000
     */
    timeout?: number;
    /**
     * The most milliseconds for all tries and the waits between them, above 0.
     *
     * @defaultValue Infinity
     */
    totalTimeout?: number;
    /**
     * How many tries at most, the first included: a positive integer, or
     * `Infinity` for no limit.
     *
     * @defaultValue 3
     */
    maximumAttempts?: number;
    /**
     * The backoff after the first failed try, in milliseconds, before jitter.
     *
     * @defaultValue 500
     */
    baseDelay?: number;
    /**
     * The longest backoff in milliseconds. A wait the server asks for is added
     * to the backoff and is not capped by this.
     *
     * @defaultValue 30000
     */
    maximumDelay?: number;
    /**
     * The longest wait a server may ask for, in milliseconds. A longer one
     * rejects the call at once, and so does one above 2147483647, about 24.8
     * days, which a timer cannot hold.
     *
     * @defaultValue 60000
     */
    maximumRetryAfter?: number;
    /**
     * The most decoded bytes of the body of an accepted response, 0 or more.
     * An error body has its own limit of 1 MiB.
     *
     * @defaultValue 104857600 (100 MiB)
     */
    maximumSize?: number;
    /**
     * Returns whether a status is a success.
     *
     * @defaultValue 200 to 299
     */
    acceptStatus?: (status: number) => boolean;
    /** Hooks. Those of the client run first, then those of the call. */
    hooks?: readonly FetchHookType[];
    /** Stops the call. The signal of the client and of the call both count. */
    signal?: AbortSignal;
    /**
     * Further settings for `fetch`, such as `credentials`, `redirect` or
     * `cache`. Those of a call are merged over those of the client.
     */
    init?: Omit<RequestInit, "method" | "headers" | "body" | "signal">;
};

/** Arguments for {@link createFetchClient}. */
export type FetchClientOptionsType = FetchSettingsType & {
    /**
     * The start of every URL, such as `https://api.example.com/v1`. Without it
     * each `path` goes to `fetch` as written.
     */
    base?: string;
    /**
     * What sends the request.
     *
     * @defaultValue the global `fetch`, looked up at each call
     */
    fetch?: (url: string, init: RequestInit) => Promise<Response>;
};

/** One request of a client. */
export type FetchRequestType = FetchSettingsType & {
    /**
     * The path to add to `base`, or a full URL of the same origin as `base`,
     * such as the next page of a `Link` header.
     *
     * @defaultValue ""
     */
    path?: string;
    /**
     * The values of the `:name` parts of `path`, which are then encoded. With
     * them `path` holds no query or fragment: give the query as `query`.
     */
    pathParameters?: BuildUrlArgumentsType["pathParameters"];
    /**
     * The request method, sent in upper case.
     *
     * @defaultValue "GET"
     */
    method?: string;
    /** A value to send as JSON. Give this or `body`, not both. */
    json?: unknown;
    /** A body to send as it is. */
    body?: RequestInit["body"];
    /**
     * Whether the request may be sent again. `false` never retries.
     *
     * @defaultValue true for an idempotent method or an `Idempotency-Key`
     * header
     */
    isIdempotent?: boolean;
    /**
     * Called as the response body arrives. A retry starts it again. It is not
     * awaited, so an async one must handle its own rejection.
     */
    onProgress?: (progress: BodyProgressType) => void;
};

/** What a successful response can be read as, by the name `as` takes. */
export type FetchResultType = {
    /** The parsed JSON, or `undefined` for an empty body. */
    json: unknown;
    /** The body decoded as UTF-8. */
    text: string;
    /** The body bytes. */
    bytes: Uint8Array;
    /** The body as a `Blob` with the content type of the response. */
    blob: Blob;
    /** The response itself, its body unread. */
    response: Response;
};

/** A client that `createFetchClient` made. */
export type FetchClientType = {
    /** Sends a request and returns what `parse` makes of its JSON. */
    <Value>(
        request: FetchRequestType & {
            as?: "json";
            /**
             * Checks the parsed JSON and returns it typed, such as
             * `Schema.parse`.
             */
            parse: (value: unknown) => Value | PromiseLike<Value>;
        },
    ): Promise<Value>;
    /** Sends a request and returns its response in the form of `as`. */
    <As extends keyof FetchResultType>(
        request: FetchRequestType & {
            /** What to return. */
            as: As;
        },
    ): Promise<FetchResultType[As]>;
    /**
     * Sends a request whose `as` is left out or may be. The result is
     * `unknown`, as the JSON is.
     */
    (
        request: FetchRequestType & {
            /**
             * What to return.
             *
             * @defaultValue "json"
             */
            as?: keyof FetchResultType | undefined;
        },
    ): Promise<unknown>;
};

/** What a hook knows about the request being sent. */
export type FetchContextType = {
    /** The full URL. */
    url: string;
    /** The method in upper case. */
    method: string;
    /** The headers of this send, which `onRequest` may change. */
    headers: Headers;
    /** The try, counted from 1. */
    attempt: number;
    /**
     * Whether this send is the one a hook asked for with `"retry"`, after
     * which another `"retry"` is ignored.
     */
    isResend: boolean;
};

/** Functions a client calls around each send. */
export type FetchHookType = {
    /** Called before every send. */
    onRequest?: (context: FetchContextType) => void | Promise<void>;
    /**
     * Called for every response, before its status is checked. Read the body
     * of a `clone()` only. `"retry"` sends the request again, once per call;
     * a stream body is not sent again.
     */
    onResponse?: (
        context: FetchContextType & { response: Response },
    ) => void | "retry" | Promise<void | "retry">;
    /**
     * Called before the wait of a retry. It is not awaited, so an async one
     * must handle its own rejection.
     */
    onRetry?: (event: {
        /** The full URL. */
        url: string;
        /** The method in upper case. */
        method: string;
        /** Why the try failed. */
        error: unknown;
        /** The try that failed, counted from 1. */
        attempt: number;
        /** Milliseconds until the next try. */
        delay: number;
    }) => void;
};
