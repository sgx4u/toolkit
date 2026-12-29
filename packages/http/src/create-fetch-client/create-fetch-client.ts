import { getBackoffDelay, retry, withTimeout } from "@sgx4u/async";
import { parseJson, stringifyJson } from "@sgx4u/json";
import { getRateLimitReset } from "../get-rate-limit-reset/get-rate-limit-reset.js";
import { getRetryAfter } from "../get-retry-after/get-retry-after.js";
import { getStatusText } from "../get-status-text/get-status-text.js";
import { upstreamErrorKey } from "../constants/http-error.constant.js";
import { HttpError } from "../http-error/http-error.js";
import { isIdempotentMethod } from "../is-idempotent-method/is-idempotent-method.js";
import { isNetworkError } from "../is-network-error/is-network-error.js";
import { isRetryableStatus } from "../is-retryable-status/is-retryable-status.js";
import { buildUrl } from "../build-url/build-url.js";
import type { BuildUrlArgumentsType } from "../build-url/build-url.type.js";
import { readBodyBytes } from "../read-body-bytes/read-body-bytes.js";
import { ResponseBodyError } from "../response-body-error/response-body-error.js";
import {
    assertCount,
    assertNotNegative,
    assertPositive,
} from "../utils/assert-number.util.js";
import {
    describeUrl,
    redactError,
    redactUrlError,
} from "../utils/redact.util.js";
import { isStreamBody } from "../utils/stream-body.util.js";
import { toTimerDelay } from "../utils/timer-delay.util.js";
import { readUrl, splitUrl } from "../utils/url-text.util.js";
import type {
    FetchClientOptionsType,
    FetchClientType,
    FetchContextType,
    FetchRequestType,
    FetchResultType,
    FetchSettingsType,
} from "./create-fetch-client.type.js";

const defaultTimeout = 30_000;
const defaultMaximumRetryAfter = 60_000;
const errorBodySize = 1024 * 1024;
const previewLength = 200;

/** What sends one request. */
type SendType = NonNullable<FetchClientOptionsType["fetch"]>;

/** A request with the fields that only one of the overloads takes. */
type AnyRequestType = FetchRequestType & {
    as?: keyof FetchResultType;
    parse?: (value: unknown) => unknown;
};

/** Everything one call keeps while it is sent. */
type CallType = {
    send: SendType;
    settings: AnyRequestType;
    url: string;
    method: string;
    headers: Headers;
    body: RequestInit["body"] | undefined;
    isStream: boolean;
    /** The headers of the last send, which a hook may have changed. */
    sentHeaders: Headers;
    hasResent: boolean;
    /** What callbacks of the caller threw, which is never retried. */
    callbackErrors: Set<unknown>;
    /** The rejections of tries that ran out of time. */
    timeouts: Set<unknown>;
};

/** A response that was accepted, with its body unless it was left unread. */
type AnswerType = { response: Response; bytes: Uint8Array };

/** Which try and send is running. */
type SendPositionType = {
    attempt: number;
    isResend: boolean;
    signal: AbortSignal;
};

/**
 * Creates a client over `fetch` that returns checked data or a clear error.
 *
 * The client takes one object per request. A setting of the request replaces
 * the client's, and one that is `undefined` keeps it. A successful response is
 * read as JSON, or as `as` says; an empty body gives `undefined`. The JSON is
 * `unknown` until `parse` checks it. `parse` runs once, after the tries, with
 * the value as its one argument, and its error passes through.
 *
 * A status that `acceptStatus` refuses rejects with an {@link HttpError}. Its
 * message names the method and the URL without credentials, query and fragment,
 * and its `details` are the error body: the parsed JSON, else the text, else
 * `undefined`. A body above 1 MiB, or one that does not arrive within the
 * `timeout` of the try, gives `undefined`. `totalTimeout` and `signal` still
 * reject with their own error while it is read. {@link toProblemDetails} writes
 * this error as a plain 500, so that none of it reaches your own client.
 *
 * A request is tried again only when its method is idempotent, `isIdempotent`
 * is `true` or it has an `Idempotency-Key` header, its body is not a stream,
 * and the failure is a retryable status, a network error or a try that ran out
 * of time. The wait is the backoff, plus what the server asked for with
 * `Retry-After` or, on a 429, its rate-limit headers. The last error is what
 * rejects the call.
 *
 * With `base`, a `path` cannot leave its host: a full URL of another origin is
 * refused, and `//other.host` is a path of `base`. A full URL without `//`
 * after its scheme, such as `https:/a.com`, is refused too, because a browser
 * page reads it as relative to its own host. A full URL of the same origin is
 * used as written. Without `base`, `path` goes to `fetch` as written, with the
 * query added. A client `query` name that `path` already holds is not added
 * again; a list or an object is also held as `name[...]`.
 *
 * No message of the client's own holds the credentials, query or fragment of
 * the URL. An error of `fetch`, of the path pattern or of a header that quotes
 * one of these is replaced by one of the same name without it and without its
 * cause, and so is the platform's refusal of a header value. An error of
 * `fetch` that quotes a header value is passed on as it is.
 *
 * With `as: "response"` the response comes back unread once its status is
 * accepted: the time and size limits do not cover its body, and `signal` still
 * does.
 *
 * @returns The client.
 * @throws {RangeError} When a number of the options is out of range. A call
 * rejects with a `RangeError` for such a number of its own, for `json` with
 * `body`, for a body with `GET` or `HEAD`, for `json` with no JSON form, for a
 * full URL of another origin, without `//`, next to a relative `base` or with
 * `pathParameters`, and when
 * `pathParameters` do not fill `path`. It also rejects with `HttpError`,
 * {@link ResponseBodyError}, a `TimeoutError` `DOMException`, the reason of
 * `signal`, the error of `fetch`, or what a hook or `parse` throws.
 * @example
 * const api = createFetchClient({
 *     base: "https://api.example.com/v1",
 *     fetch: async (url) => Response.json({ url }),
 * });
 * await api({ path: "/users/:id", pathParameters: { id: "a/b" }, query: { page: 2 } })
 * // { url: "https://api.example.com/v1/users/a%2Fb?page=2" }
 *
 * const missing = createFetchClient({
 *     base: "https://api.example.com",
 *     fetch: async () => Response.json({ title: "No user" }, { status: 404 }),
 * });
 * await missing({ path: "/users/7" })
 * // rejects with an HttpError: status 404, details { title: "No user" }
 * @see {@link createTokenHook} Adds and refreshes a bearer token.
 */
export function createFetchClient(
    options: FetchClientOptionsType = {},
): FetchClientType {
    const { base, fetch: send = sendWithPlatform, ...defaults } = options;
    assertLimits(defaults);

    const client = async (request: AnyRequestType): Promise<unknown> => {
        const call = createCall({ base, send, defaults, request });
        const answer = await sendWithRetries(call);

        return readResult(call, answer);
    };

    return client as FetchClientType;
}

/** Calls the global `fetch` of the moment, so that a mock of it is used. */
function sendWithPlatform(url: string, init: RequestInit): Promise<Response> {
    return globalThis.fetch(url, init);
}

/** Refuses a number that would hang a call or silently do something else. */
function assertLimits(settings: FetchSettingsType): void {
    const functionName = "createFetchClient";
    // A setting that is not given gets a value that passes.
    const {
        timeout = Infinity,
        totalTimeout = Infinity,
        maximumAttempts = Infinity,
        baseDelay = 0,
        maximumDelay = 0,
        maximumRetryAfter = 0,
        maximumSize = 0,
    } = settings;
    for (const [name, value] of Object.entries({ timeout, totalTimeout })) {
        assertPositive({ functionName, name, value });
    }

    assertCount({
        functionName,
        name: "maximumAttempts",
        value: maximumAttempts,
        minimum: 1,
    });
    const amounts = { baseDelay, maximumDelay, maximumRetryAfter, maximumSize };
    for (const [name, value] of Object.entries(amounts)) {
        assertNotNegative({ functionName, name, value });
    }
}

/** Merges the client and the request into what is sent. */
function createCall({
    base,
    send,
    defaults,
    request,
}: {
    base: string | undefined;
    send: SendType;
    defaults: FetchSettingsType;
    request: AnyRequestType;
}): CallType {
    const signals = [defaults.signal, request.signal].filter(
        (signal) => signal !== undefined,
    );
    const settings: AnyRequestType = {
        ...defaults,
        ...omitUndefined(request),
        hooks: [...(defaults.hooks ?? []), ...(request.hooks ?? [])],
        init: { ...defaults.init, ...omitUndefined(request.init) },
        ...(signals.length === 0 ? {} : { signal: AbortSignal.any(signals) }),
    };
    assertLimits(settings);

    const method = (settings.method ?? "GET").toUpperCase();
    const headers = mergeHeaders([defaults.headers, request.headers]);
    const body = createBody({ method, request: settings });
    if (settings.json !== undefined && !headers.has("content-type")) {
        headers.set("content-type", "application/json");
    }
    if ((settings.as ?? "json") === "json" && !headers.has("accept")) {
        headers.set("accept", "application/json");
    }

    return {
        send,
        settings,
        url: createRequestUrl({
            base,
            settings,
            clientQuery: defaults.query ?? {},
            callQuery: request.query ?? {},
        }),
        method,
        headers,
        body,
        isStream: isStreamBody(body),
        sentHeaders: headers,
        hasResent: false,
        callbackErrors: new Set(),
        timeouts: new Set(),
    };
}

/** A copy without the `undefined` values, which leave a setting as it was. */
function omitUndefined<Value extends object>(
    value: Value | undefined,
): Partial<Value> {
    return Object.fromEntries(
        Object.entries(value ?? {}).filter(([, item]) => item !== undefined),
    ) as Partial<Value>;
}

/** Applies header sources in order, so that a later name replaces an earlier. */
function mergeHeaders(
    sources: readonly FetchSettingsType["headers"][],
): Headers {
    const headers = new Headers();
    const values: string[] = [];
    try {
        for (const source of sources) {
            if (source === undefined) continue;
            if (Symbol.iterator in source) {
                const pairs = [
                    ...(source as Iterable<readonly [string, string]>),
                ];
                for (const [name] of pairs) headers.delete(name);
                for (const [name, value] of pairs) {
                    values.push(value);
                    headers.append(name, value);
                }

                continue;
            }

            for (const [name, value] of Object.entries(source)) {
                if (value === undefined) {
                    headers.delete(name);
                    continue;
                }

                values.push(value);
                headers.set(name, value);
            }
        }
    } catch (error) {
        // The platform quotes a value without its outer whitespace.
        throw redactError(
            error,
            values.map((value) => [String(value).trim(), "[hidden]"] as const),
        );
    }

    return headers;
}

/** The body to send, from `json` or `body`. */
function createBody({
    method,
    request: { json, body },
}: {
    method: string;
    request: AnyRequestType;
}): RequestInit["body"] | undefined {
    const hasBody = body !== undefined && body !== null;
    if (json !== undefined && hasBody) {
        throw new RangeError(
            "createFetchClient: body must be left out when json is given, received both",
        );
    }
    if (
        (json !== undefined || hasBody) &&
        (method === "GET" || method === "HEAD")
    ) {
        throw new RangeError(
            `createFetchClient: method must be one that takes a body, received ${method} with a body`,
        );
    }
    if (json === undefined) return hasBody ? body : undefined;

    const text = stringifyJson({ value: json });
    if (text === undefined) {
        throw new RangeError(
            `createFetchClient: json must be a value JSON can write, received a ${typeof json} that it cannot`,
        );
    }

    return text;
}

/** Builds the URL of a request and keeps it on the host of `base`. */
function createRequestUrl({
    base = "",
    settings,
    clientQuery,
    callQuery,
}: {
    base: string | undefined;
    settings: AnyRequestType;
    clientQuery: NonNullable<FetchSettingsType["query"]>;
    callQuery: NonNullable<FetchSettingsType["query"]>;
}): string {
    const { path = "", pathParameters, arrayFormat, nested } = settings;
    const isFullUrl = /^(?:https?:|[a-z][a-z\d+.-]*:\/\/)/i.test(path);
    const hasOrigin = isFullUrl || (base === "" && /^[/\\]{2}/.test(path));
    if (pathParameters !== undefined && hasOrigin) {
        throw new RangeError(
            "createFetchClient: path must have no origin with pathParameters, received a full URL",
        );
    }
    // A browser reads `https:/a.com` as relative to the page it is on.
    if (isFullUrl && base !== "" && !/^[^:]+:\/\//.test(path)) {
        throw new RangeError(
            "createFetchClient: path must have // after the scheme of a full URL, received one without",
        );
    }
    if (isFullUrl && base !== "" && !hasSameOrigin(path, base)) {
        throw new RangeError(
            URL.canParse(base)
                ? "createFetchClient: path must have the origin of base, received a URL of another origin"
                : "createFetchClient: path must not be a full URL when base is relative, received a full URL",
        );
    }

    const query = {
        ...omitNamesOf(clientQuery, path),
        ...callQuery,
    };
    const parts: BuildUrlArgumentsType = {
        query,
        ...(arrayFormat === undefined ? {} : { arrayFormat }),
        ...(nested === undefined ? {} : { nested }),
    };

    try {
        return writeUrl({
            base: isFullUrl ? "" : base,
            path,
            pathParameters,
            parts,
        });
    } catch (error) {
        // A pattern that is refused is quoted whole.
        throw redactError(error, [[path, describeUrl(path)]]);
    }
}

/** Whether a full URL has the scheme, host and port of `base`. */
function hasSameOrigin(url: string, base: string): boolean {
    const origin = readUrl(url)?.origin;

    return (
        origin !== undefined &&
        origin !== "null" &&
        origin === readUrl(base)?.origin
    );
}

/** The query without the names a URL already holds. */
function omitNamesOf(
    query: NonNullable<FetchSettingsType["query"]>,
    url: string,
): NonNullable<FetchSettingsType["query"]> {
    const held = new URLSearchParams(splitUrl(url).query);
    const keys = [...held.keys()];

    // A list and a nested object may be written as `name[...]`.
    return Object.fromEntries(
        Object.entries(query).filter(
            ([name, value]) =>
                !held.has(name) &&
                !(
                    typeof value === "object" &&
                    keys.some((key) => key.startsWith(`${name}[`))
                ),
        ),
    );
}

/** Adds `path` to `base`, or writes it as the whole URL when there is none. */
function writeUrl({
    base,
    path,
    pathParameters,
    parts,
}: {
    base: string;
    path: string;
    pathParameters: AnyRequestType["pathParameters"];
    parts: BuildUrlArgumentsType;
}): string {
    if (base !== "") {
        return buildUrl({
            ...parts,
            base,
            path,
            ...(pathParameters === undefined ? {} : { pathParameters }),
        });
    }

    const written =
        pathParameters === undefined
            ? path
            : buildUrl({ path, pathParameters });

    return Object.values(parts.query!).every((value) => value === undefined)
        ? written
        : buildUrl({ ...parts, base: written });
}

/** Runs the tries of a call within its total time. */
function sendWithRetries(call: CallType): Promise<AnswerType> {
    const {
        totalTimeout = Infinity,
        maximumAttempts = 3,
        signal,
    } = call.settings;
    const deadline = performance.now() + totalTimeout;
    let delay = 0;

    return withTimeout({
        timeout: totalTimeout,
        signal,
        run: (totalSignal) =>
            retry({
                maximumAttempts,
                signal: totalSignal,
                run: ({ attempt }) =>
                    sendAttempt(call, { attempt, signal: totalSignal }),
                shouldRetry: (error, attempt) => {
                    const next = getRetryDelay({ call, error, attempt });
                    delay = next ?? 0;

                    return (
                        next !== undefined &&
                        next <= deadline - performance.now()
                    );
                },
                getDelay: () => delay,
                onRetry: (event) => {
                    for (const hook of call.settings.hooks!) {
                        hook.onRetry?.({
                            url: call.url,
                            method: call.method,
                            ...event,
                        });
                    }
                },
            }),
    });
}

/** Sends one try, and once per call sends again when a hook asks for it. */
async function sendAttempt(
    call: CallType,
    position: Omit<SendPositionType, "isResend">,
): Promise<AnswerType> {
    return (
        (await sendOnce(call, { ...position, isResend: false })) ??
        (await sendOnce(call, { ...position, isResend: true }))!
    );
}

/**
 * Sends once within the time of one try. `undefined` means that a hook asks
 * for the request to be sent again.
 */
async function sendOnce(
    call: CallType,
    position: SendPositionType,
): Promise<AnswerType | undefined> {
    let trySignal: AbortSignal | undefined;
    let refused: Response | undefined;
    try {
        return await withTimeout({
            timeout: call.settings.timeout ?? defaultTimeout,
            signal: position.signal,
            run: async (signal) => {
                trySignal = signal;
                const response = await sendRequest(call, position, signal);
                if (response === undefined) return undefined;

                if (!isAccepted(call, response)) {
                    refused = response;
                    throw createStatusError({
                        call,
                        response,
                        details: await readErrorDetails(response, signal),
                    });
                }

                return readAnswer(call, response, signal);
            },
        });
    } catch (error) {
        const isOutOfTime =
            !position.signal.aborted &&
            trySignal?.aborted === true &&
            error === trySignal.reason;
        if (!isOutOfTime) throw error;
        // A stalled error body must not hide the status.
        if (refused !== undefined) {
            throw createStatusError({ call, response: refused });
        }

        call.timeouts.add(error);
        throw error;
    }
}

/** Runs the hooks around one `fetch`. */
async function sendRequest(
    call: CallType,
    { attempt, isResend }: SendPositionType,
    signal: AbortSignal,
): Promise<Response | undefined> {
    const { url, method, body, isStream } = call;
    const hooks = call.settings.hooks!;
    const headers = new Headers(call.headers);
    const context: FetchContextType = {
        url,
        method,
        headers,
        attempt,
        isResend,
    };
    call.sentHeaders = headers;
    for (const hook of hooks) {
        await runHook(call, () => hook.onRequest?.(context));
        signal.throwIfAborted();
    }

    const init: RequestInit & { duplex?: "half" } = {
        ...call.settings.init,
        method,
        headers,
        signal,
        ...(body === undefined ? {} : { body }),
        ...(isStream ? { duplex: "half" } : {}),
    };
    // Called without `this`: a browser's `fetch` refuses the object as one.
    const { send } = call;
    let response: Response;
    try {
        response = await send(url, init);
    } catch (error) {
        throw redactUrlError(error, url);
    }

    let wantsResend = false;
    try {
        signal.throwIfAborted();
        for (const hook of hooks) {
            const answer = await runHook(call, () =>
                hook.onResponse?.({ ...context, response }),
            );
            signal.throwIfAborted();
            wantsResend ||= answer === "retry";
        }
    } catch (error) {
        discardBody(response);
        throw error;
    }

    if (!wantsResend || call.hasResent || isStream) return response;

    call.hasResent = true;
    discardBody(response);

    return undefined;
}

/** Asks `acceptStatus`, and gives up the body when it throws. */
function isAccepted(call: CallType, response: Response): boolean {
    const { acceptStatus = isSuccess } = call.settings;
    try {
        return runCallback(call, () => acceptStatus(response.status));
    } catch (error) {
        discardBody(response);
        throw error;
    }
}

/** The default success statuses. */
function isSuccess(status: number): boolean {
    return status >= 200 && status <= 299;
}

/** Runs a callback of the caller and remembers what it throws. */
function runCallback<Value>(call: CallType, callback: () => Value): Value {
    try {
        return callback();
    } catch (error) {
        call.callbackErrors.add(error);
        throw error;
    }
}

/** Runs a hook and remembers what it throws or rejects with. */
async function runHook<Value>(
    call: CallType,
    hook: () => Value | PromiseLike<Value>,
): Promise<Value> {
    try {
        return await hook();
    } catch (error) {
        call.callbackErrors.add(error);
        throw error;
    }
}

/** Gives up a body nobody will read, which frees its connection. */
function discardBody(response: Response): void {
    // Not awaited: the cancel of a cloned body waits for the other copy.
    response.body?.cancel().catch(() => undefined);
}

/** The error for a status that is not accepted. */
function createStatusError({
    call: { method, url },
    response: { status, statusText, headers },
    details,
}: {
    call: CallType;
    response: Response;
    details?: unknown;
}): HttpError {
    // HTTP/2 has no reason phrase.
    const phrase = statusText || (getStatusText(status) ?? "");

    const error = new HttpError({
        status,
        statusText: phrase,
        message: `${method} ${describeUrl(url)}: ${status} ${phrase}`.trim(),
        headers,
        details,
    });

    // Not enumerable, so it stays out of logs and comparisons.
    return Object.defineProperty(error, upstreamErrorKey, { value: true });
}

/** The parsed JSON of an error body, else its text, else `undefined`. */
async function readErrorDetails(
    response: Response,
    signal: AbortSignal,
): Promise<unknown> {
    try {
        const bytes = await readBodyBytes({
            body: response,
            maximumSize: errorBodySize,
            signal,
        });
        const text = new TextDecoder().decode(bytes);

        const value = parseJson(text);

        // `null` is a parsed value, not a failed parse.
        return value !== undefined ? value : text || undefined;
    } catch {
        // A broken or large body, or one a hook used, must not hide the status.
        return undefined;
    }
}

/** Reads the body of an accepted response, unless it is asked for unread. */
async function readAnswer(
    call: CallType,
    response: Response,
    signal: AbortSignal,
): Promise<AnswerType> {
    const { as, maximumSize, onProgress } = call.settings;
    if (as === "response") return { response, bytes: new Uint8Array(0) };

    const bytes = await readBodyBytes({
        body: response,
        signal,
        ...(maximumSize === undefined ? {} : { maximumSize }),
        ...(onProgress === undefined
            ? {}
            : {
                  onProgress: (progress) =>
                      runCallback(call, () => onProgress(progress)),
              }),
    });

    return { response, bytes };
}

/** The wait before the next try, or `undefined` when there is none. */
function getRetryDelay({
    call,
    error,
    attempt,
}: {
    call: CallType;
    error: unknown;
    attempt: number;
}): number | undefined {
    if (!isRepeatable(call) || !isTransient(call, error)) return undefined;

    const {
        baseDelay,
        maximumDelay,
        maximumRetryAfter = defaultMaximumRetryAfter,
    } = call.settings;
    const serverWait = readServerWait(error);
    // A timer would cut a longer wait short, and send before the server asked.
    if (serverWait > toTimerDelay(maximumRetryAfter)) return undefined;

    return (
        serverWait +
        getBackoffDelay({
            attempt,
            ...(baseDelay === undefined ? {} : { baseDelay }),
            ...(maximumDelay === undefined ? {} : { maximumDelay }),
        })
    );
}

/** Whether sending the request again is safe and possible. */
function isRepeatable({
    settings: { isIdempotent },
    method,
    sentHeaders,
    isStream,
}: CallType): boolean {
    if (isStream || isIdempotent === false) return false;

    return (
        isIdempotent === true ||
        isIdempotentMethod(method) ||
        sentHeaders.has("idempotency-key")
    );
}

/** Whether a failure may be gone at the next try. */
function isTransient(call: CallType, error: unknown): boolean {
    if (call.callbackErrors.has(error)) return false;
    if (error instanceof HttpError) return isRetryableStatus(error.status);

    return call.timeouts.has(error) || isNetworkError(error);
}

/** The milliseconds the server asked to wait, or 0. */
function readServerWait(error: unknown): number {
    if (!(error instanceof HttpError)) return 0;
    if (error.status === 429) {
        return getRateLimitReset({ headers: error.headers }) ?? 0;
    }

    const value = error.headers["retry-after"];

    return typeof value === "string" ? (getRetryAfter(value) ?? 0) : 0;
}

/** Turns an accepted answer into what the call asked for. */
async function readResult(
    { settings: { as = "json", parse }, method, url }: CallType,
    { response, bytes }: AnswerType,
): Promise<unknown> {
    if (as === "response") return response;
    if (as === "bytes") return bytes;
    if (as === "blob") {
        return new Blob([bytes as Uint8Array<ArrayBuffer>], {
            type: response.headers.get("content-type") ?? "",
        });
    }

    const text = new TextDecoder().decode(bytes);
    if (as === "text") return text;

    const value = text === "" ? undefined : parseJson(text);
    if (value === undefined && text !== "") {
        throw new ResponseBodyError(
            `${method} ${describeUrl(url)}: the response body is not JSON (status ${response.status})`,
            {
                details: {
                    reason: "invalid-json",
                    status: response.status,
                    preview: text.slice(0, previewLength),
                },
            },
        );
    }

    return parse === undefined ? value : parse(value);
}
