import { constants as bufferConstants } from "node:buffer";
import { Agent as HttpAgent, request as httpRequest } from "node:http";
import type { IncomingMessage } from "node:http";
import { Agent as HttpsAgent, request as httpsRequest } from "node:https";
import type { LookupFunction } from "node:net";
import { Readable } from "node:stream";
import { promisify } from "node:util";
import {
    brotliDecompress,
    constants as zlibConstants,
    gunzip,
    inflate,
    inflateRaw,
} from "node:zlib";
import { withTimeout } from "@sgx4u/async";
import { readBodyBytes } from "../read-body-bytes/read-body-bytes.js";
import { createPublicLookup } from "../create-public-lookup/create-public-lookup.js";
import { parsePublicUrl } from "../parse-public-url/parse-public-url.js";
import { PublicUrlError } from "../public-url-error/public-url-error.js";
import type { PublicUrlErrorReasonType } from "../public-url-error/public-url-error.type.js";
import { assertNotNegative } from "../utils/assert-number.util.js";
import { isToken } from "../utils/header-text.util.js";
import { assertPorts, defaultPorts } from "../utils/ports.util.js";
import { createTooLargeError } from "../utils/too-large-error.util.js";
import { readUrl } from "../utils/url-text.util.js";
import type { FetchPublicUrlArgumentsType } from "./fetch-public-url.type.js";

const redirectStatuses = [301, 302, 303, 307, 308];
/** The headers that may go to another origin. */
const sharedHeaders = [
    "accept",
    "accept-encoding",
    "accept-language",
    "user-agent",
];
/** The headers that describe a body, which leave with it. */
const bodyHeaders = [
    "content-encoding",
    "content-language",
    "content-location",
    "content-type",
];
/** The body headers without which another origin cannot read the body. */
const neededBodyHeaders = ["content-encoding", "content-type"];
const forbiddenHeaders =
    /^(?:host|content-length|connection|transfer-encoding|upgrade|expect|te|trailer|keep-alive|proxy-.*)$/;
const maximumCodings = 5;

/** Opens the connection of a request, in place of the one of the agent. */
export type ConnectType = HttpAgent["createConnection"];

/** A call with its defaults filled in and its arguments checked. */
type CallType = {
    method: string;
    headers: Headers;
    body: string | Uint8Array | undefined;
    allowedPorts: readonly number[];
    isUrlAllowed: ((url: URL) => boolean) | undefined;
    maximumRedirects: number;
    maximumSize: number;
    lookup: LookupFunction;
    connect: ConnectType | undefined;
};

/**
 * Fetches a URL from a user or a model without reaching the private network.
 *
 * Every hop, the first URL and each redirect, passes the same check: the scheme
 * is `http` or `https`, there is no user name or password, the port is allowed,
 * and the host is public. A host name is checked inside the connection's own
 * `lookup`, so the socket can use only the checked addresses and there is no
 * second DNS query to rebind. All of its addresses must be public, and
 * `168.63.129.16`, Azure's platform endpoint, is refused in every form. No
 * option allows a private address. Each hop has a connection of its own, which
 * uses no proxy. A service of your own on its own public address is public to
 * this check.
 *
 * Redirects 301, 302, 303, 307 and 308 with a `Location` are followed; without
 * one the response is returned. 301 and 302 turn a `POST` into a `GET`, and 303
 * turns every method but `GET` and `HEAD` into one; the body and the headers
 * that describe it are then dropped. On a redirect to another origin only
 * `accept`, `accept-encoding`, `accept-language`, `user-agent` and, when the
 * body is sent again, `content-encoding` and `content-type` stay. A body that a
 * 307 or 308 sends again goes to the other origin too.
 *
 * The body is read before the call returns. `accept-encoding: gzip, deflate,
 * br` is sent unless you set the header. `gzip`, `x-gzip`, `deflate` (zlib or
 * raw) and `br` are decoded, at most five in one response; the
 * `content-encoding` header stays, as with `fetch`. A compressed body that ends
 * early gives the bytes it holds. A `HEAD` response and the statuses 204, 205
 * and 304 have no body.
 *
 * The errors of this function hold no resolved address. A network error is
 * Node's own, passed through as it is, so it can name the public address that
 * was dialled for a hop, such as `connect ECONNREFUSED 93.184.215.14:443`. Do
 * not show it to an end user.
 *
 * @returns A standard `Response` with any status, its `url` without a fragment
 * and `redirected` set. `clone()` loses those two.
 * @throws As a rejection, a `PublicUrlError` for a refused URL or response, a
 * `ResponseBodyError` with `details.reason` `"too-large"`, a `TimeoutError`
 * `DOMException`, the reason of `signal`, the network error of Node, what
 * `isUrlAllowed` throws, or a `RangeError` for an argument that is not allowed.
 * @example
 * const page = await fetchPublicUrl({ url: "https://example.com" });
 * page.url // "https://example.com/"
 * await fetchPublicUrl({ url: "http://169.254.169.254/latest/meta-data" })
 * // rejects with a PublicUrlError, details.reason "private-address"
 * @see {@link parsePublicUrl} Checks a URL without fetching it.
 * @see {@link createPublicLookup} The address check for a client of your own.
 */
export async function fetchPublicUrl(
    input: FetchPublicUrlArgumentsType,
): Promise<Response> {
    return fetchThrough(input, undefined);
}

/**
 * {@link fetchPublicUrl} with the connection opened by `connect`. It is not
 * exported from the package: it lets a test reach a local server from below the
 * address check.
 */
export async function fetchThrough(
    input: FetchPublicUrlArgumentsType,
    connect: ConnectType | undefined,
): Promise<Response> {
    const call = createCall(input, connect);
    const { timeout = 30_000, signal } = input;
    assertNotNegative({
        functionName: "fetchPublicUrl",
        name: "timeout",
        value: timeout,
    });

    return withTimeout({
        timeout,
        signal,
        run: (combined) => followRedirects(call, input.url, combined),
    });
}

/** Checks the arguments and fills in the defaults. */
function createCall(
    {
        method = "GET",
        headers,
        body,
        allowedPorts = defaultPorts,
        isUrlAllowed,
        maximumRedirects = 5,
        maximumSize = 10 * 1024 * 1024,
        lookup,
    }: FetchPublicUrlArgumentsType,
    connect: ConnectType | undefined,
): CallType {
    assertPorts("fetchPublicUrl", allowedPorts);
    if (!(Number.isInteger(maximumRedirects) && maximumRedirects >= 0)) {
        throw new RangeError(
            `fetchPublicUrl: maximumRedirects must be a whole number of 0 or more, received ${maximumRedirects}`,
        );
    }

    assertNotNegative({
        functionName: "fetchPublicUrl",
        name: "maximumSize",
        value: maximumSize,
    });
    const name = method.toUpperCase();
    if (!isToken(name) || ["CONNECT", "TRACE", "TRACK"].includes(name)) {
        throw new RangeError(
            `fetchPublicUrl: method must be an HTTP method other than CONNECT, TRACE and TRACK, received ${JSON.stringify(method)}`,
        );
    }
    if (body !== undefined && (name === "GET" || name === "HEAD")) {
        throw new RangeError(
            `fetchPublicUrl: method must be one that takes a body, received ${name} with a body`,
        );
    }

    return {
        method: name,
        headers: createRequestHeaders(headers),
        body,
        allowedPorts,
        isUrlAllowed,
        maximumRedirects,
        maximumSize,
        lookup: createPublicLookup({ lookup }),
        connect,
    };
}

/**
 * Reads the headers of the caller and adds `accept-encoding`. No error quotes a
 * value, which can be a secret.
 */
function createRequestHeaders(
    source: FetchPublicUrlArgumentsType["headers"] = {},
): Headers {
    const pairs =
        Symbol.iterator in source
            ? [...(source as Iterable<readonly [string, string]>)]
            : Object.entries(source);
    const headers = new Headers();
    const invalid = new RangeError(
        "fetchPublicUrl: headers must be valid header names and values, received one that is not",
    );
    for (const [name, value] of pairs) {
        if (value === undefined) continue;
        try {
            headers.append(name, value);
        } catch {
            // The error of the platform quotes the value.
            throw invalid;
        }
    }
    for (const [name, value] of headers) {
        if (forbiddenHeaders.test(name)) {
            throw new RangeError(
                `fetchPublicUrl: headers must not set the connection, received ${name}`,
            );
        }
        // Node refuses the other control characters.
        if (/[^\t\x20-\x7e\x80-\xff]/.test(value)) throw invalid;
    }

    if (!headers.has("accept-encoding")) {
        headers.set("accept-encoding", "gzip, deflate, br");
    }

    return headers;
}

/** Sends the request and follows each redirect after the same check. */
async function followRedirects(
    call: CallType,
    text: string,
    signal: AbortSignal,
): Promise<Response> {
    let url = checkUrl(call, text);
    let { method, headers, body } = call;
    for (let redirects = 0; ; redirects += 1) {
        signal.throwIfAborted();
        const agent = createAgent(url, call.connect);
        try {
            const incoming = await sendRequest({
                url,
                method,
                headers,
                body,
                agent,
                lookup: call.lookup,
                signal,
            });
            const status = incoming.statusCode!;
            const { location } = incoming.headers;
            if (!redirectStatuses.includes(status) || location === undefined) {
                const response = await readResponse(
                    call,
                    incoming,
                    method,
                    url,
                    signal,
                );
                Object.defineProperties(response, {
                    url: { value: url.href },
                    redirected: { value: redirects > 0 },
                });

                return response;
            }

            incoming.destroy();
            if (redirects === call.maximumRedirects) {
                throw createRefusal(
                    "too-many-redirects",
                    `The server redirected more than ${call.maximumRedirects} times`,
                    url,
                );
            }

            // Node reads header bytes as Latin-1; a URL in them is UTF-8.
            const next = checkUrl(
                call,
                Buffer.from(location, "latin1").toString(),
                url,
            );
            headers = new Headers(headers);
            if (
                ((status === 301 || status === 302) && method === "POST") ||
                (status === 303 && method !== "GET" && method !== "HEAD")
            ) {
                method = "GET";
                body = undefined;
                for (const name of bodyHeaders) headers.delete(name);
            }
            if (next.origin !== url.origin) {
                for (const name of [...headers.keys()]) {
                    const isKept =
                        sharedHeaders.includes(name) ||
                        (neededBodyHeaders.includes(name) &&
                            body !== undefined);
                    if (!isKept) headers.delete(name);
                }
            }

            url = next;
        } finally {
            agent.destroy();
        }
    }
}

/** Checks the URL of one hop and returns it without its fragment. */
function checkUrl(call: CallType, text: string, base?: URL): URL {
    const absolute = readUrl(text, base?.href)?.href ?? text;
    const result = parsePublicUrl({
        url: absolute,
        allowedPorts: call.allowedPorts,
    });
    if (!result.success) {
        throw createRefusal(
            result.reason,
            `The URL is refused: ${result.reason}`,
            readUrl(absolute),
        );
    }

    const { url } = result;
    url.hash = "";
    // A copy, so that the callback cannot change what is fetched.
    if (call.isUrlAllowed?.(new URL(url)) === false) {
        throw createRefusal(
            "not-allowed",
            "The URL is refused: not-allowed",
            url,
        );
    }

    return url;
}

/**
 * An agent for one hop. The global agent can send to a proxy, and a shared one
 * can reuse a socket that was opened without the check.
 */
function createAgent(url: URL, connect: ConnectType | undefined): HttpAgent {
    const agent = url.protocol === "http:" ? new HttpAgent() : new HttpsAgent();
    if (connect !== undefined) agent.createConnection = connect;

    return agent;
}

/** Sends one request and resolves to its response. */
function sendRequest({
    url,
    method,
    headers,
    body,
    agent,
    lookup,
    signal,
}: {
    url: URL;
    method: string;
    headers: Headers;
    body: string | Uint8Array | undefined;
    agent: HttpAgent;
    lookup: LookupFunction;
    signal: AbortSignal;
}): Promise<IncomingMessage> {
    const send = url.protocol === "http:" ? httpRequest : httpsRequest;

    return new Promise((resolve, reject) => {
        const request = send({
            host: url.hostname.replace(/^\[|\]$/g, ""),
            port: url.port,
            path: `${url.pathname}${url.search}`,
            method,
            headers: {
                ...Object.fromEntries(headers),
                ...(body === undefined
                    ? {}
                    : { "content-length": Buffer.byteLength(body) }),
            },
            agent,
            lookup,
            signal,
        });
        request.on("error", reject);
        request.on("response", resolve);
        // A 101 answer has no response event.
        request.on("upgrade", (_response, socket) => {
            socket.destroy();
            reject(
                createRefusal(
                    "invalid-response",
                    "The server switched protocols",
                    url,
                ),
            );
        });
        request.end(body);
    });
}

/** Reads and decodes the body and builds the `Response`. */
async function readResponse(
    { maximumSize }: CallType,
    incoming: IncomingMessage,
    method: string,
    url: URL,
    signal: AbortSignal,
): Promise<Response> {
    const status = incoming.statusCode!;
    const hasBody = method !== "HEAD" && ![204, 205, 304].includes(status);
    let body: Uint8Array | null = null;
    if (hasBody) {
        const codings = readCodings(incoming, url);
        if (Number(incoming.headers["content-length"]) > maximumSize) {
            incoming.destroy();
            throw createTooLargeError(maximumSize);
        }

        const bytes = await readBodyBytes({
            body: new Response(Readable.toWeb(incoming) as ReadableStream),
            maximumSize,
            signal,
        });
        body = await decodeBody(bytes, codings, maximumSize, url, signal);
    } else {
        incoming.destroy();
    }

    try {
        const headers = new Headers();
        const raw = incoming.rawHeaders;
        for (let index = 0; index < raw.length; index += 2) {
            headers.append(raw[index]!, raw[index + 1]!);
        }

        return new Response(body as Uint8Array<ArrayBuffer> | null, {
            status,
            statusText: incoming.statusMessage!,
            headers,
        });
    } catch (error) {
        throw createRefusal(
            "invalid-response",
            "The status or the headers of the response cannot be used",
            url,
            error,
        );
    }
}

/** A refusal that names the host and nothing else of the URL. */
function createRefusal(
    reason: PublicUrlErrorReasonType,
    message: string,
    url: URL | undefined,
    cause?: unknown,
): Error {
    return new PublicUrlError(message, {
        details: {
            reason,
            ...(url === undefined || url.hostname === ""
                ? {}
                : { hostname: url.hostname }),
        },
        ...(cause === undefined ? {} : { cause }),
    });
}

/** The content codings of a response, in the order they were applied. */
function readCodings(incoming: IncomingMessage, url: URL): string[] {
    const codings = (incoming.headers["content-encoding"] ?? "")
        .split(",")
        .map((coding) => coding.trim().toLowerCase())
        .filter((coding) => coding !== "" && coding !== "identity");
    const isSupported = codings.every((coding) =>
        ["gzip", "x-gzip", "deflate", "br"].includes(coding),
    );
    if (codings.length > maximumCodings || !isSupported) {
        incoming.destroy();
        throw createRefusal(
            "unsupported-encoding",
            "The body has a content coding that is not decoded",
            url,
        );
    }

    return codings;
}

/** Undoes each content coding, the last applied first, up to the limit. */
async function decodeBody(
    bytes: Uint8Array,
    codings: string[],
    maximumSize: number,
    url: URL,
    signal: AbortSignal,
): Promise<Uint8Array> {
    let decoded = bytes;
    for (const coding of [...codings].reverse()) {
        signal.throwIfAborted();
        // Nothing to decode, and zlib takes no limit of 0.
        if (decoded.length === 0) break;
        try {
            decoded = await decode(decoded, coding, maximumSize);
        } catch (error) {
            if (
                (error as NodeJS.ErrnoException).code === "ERR_BUFFER_TOO_LARGE"
            ) {
                throw createTooLargeError(maximumSize);
            }

            throw createRefusal(
                "invalid-response",
                "The compressed body cannot be decoded",
                url,
                error,
            );
        }
    }

    return decoded;
}

/**
 * Decodes one coding. A body without its trailer is accepted, as `fetch`
 * accepts it.
 */
function decode(
    bytes: Uint8Array,
    coding: string,
    maximumSize: number,
): Promise<Uint8Array> {
    const maxOutputLength = Math.floor(
        Math.min(maximumSize, bufferConstants.MAX_LENGTH),
    );
    if (coding === "br") {
        return promisify(brotliDecompress)(bytes, {
            maxOutputLength,
            finishFlush: zlibConstants.BROTLI_OPERATION_FLUSH,
        });
    }

    const options = {
        maxOutputLength,
        finishFlush: zlibConstants.Z_SYNC_FLUSH,
    };
    if (coding !== "deflate") return promisify(gunzip)(bytes, options);

    // A zlib stream starts with a header that is a multiple of 31; many
    // servers send raw deflate under the same name.
    const isZlib =
        (bytes[0]! & 0x0f) === 8 && ((bytes[0]! << 8) | bytes[1]!) % 31 === 0;

    return promisify(isZlib ? inflate : inflateRaw)(bytes, options);
}
