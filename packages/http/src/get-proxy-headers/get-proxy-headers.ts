import { headersToObject } from "../headers-to-object/headers-to-object.js";
import type { GetProxyHeadersArgumentsType } from "./get-proxy-headers.type.js";

/** Headers that belong to one connection, so they are never passed on. */
const connectionNames = [
    "connection",
    "keep-alive",
    "proxy-connection",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
];

/**
 * Returns the headers that may be passed on when a server forwards a request
 * or relays a response.
 *
 * From both, it drops `Connection`, every header that `Connection` names,
 * `Keep-Alive`, `Proxy-Connection`, `Proxy-Authenticate`,
 * `Proxy-Authorization`, `TE`, `Trailer`, `Transfer-Encoding` and `Upgrade`.
 *
 * From a request it also drops `Host`, which names your server,
 * `Accept-Encoding`, so that `fetch` asks only for what it can decode, and
 * `Expect`, which `fetch` in Node refuses to send.
 *
 * From a response with `Content-Encoding` it also drops that header and
 * `Content-Length`. This fits a body read through `fetch`, which is already
 * decompressed. A body from `node:http` is still compressed, so do not use the
 * result for it when the response has a `Content-Encoding`.
 *
 * Every other header is kept, including `Cookie`, `Authorization` and
 * `Set-Cookie`, and repeated `Set-Cookie` values stay separate. Delete
 * `cookie` and `authorization` from the result before you forward a request
 * to a server that must not get the client's credentials.
 *
 * A name or a value that `Headers` refuses is left out, such as `:path` of an
 * HTTP/2 request. The input is not changed, and nothing throws.
 *
 * @example
 * [...getProxyHeaders({ headers: { host: "a.com", accept: "text/html" }, type: "request" })]; // [["accept", "text/html"]]
 * [...getProxyHeaders({ headers: { "content-encoding": "gzip", "content-length": "29", age: "1" }, type: "response" })]; // [["age", "1"]]
 * @see {@link headersToObject} Copies every header into a plain object.
 */
export function getProxyHeaders({
    headers,
    type,
}: GetProxyHeadersArgumentsType): Headers {
    const values = new Map(Object.entries(headersToObject(headers)));
    const dropped = listDroppedNames(values, type);
    const result = new Headers();
    for (const [name, value] of values) {
        if (dropped.has(name)) continue;
        for (const item of typeof value === "string" ? [value] : value) {
            appendHeader(result, name, item);
        }
    }

    return result;
}

/** Lists the lowercase names that are not passed on. */
function listDroppedNames(
    values: ReadonlyMap<string, string | string[]>,
    type: GetProxyHeadersArgumentsType["type"],
): Set<string> {
    const connection = [values.get("connection") ?? []].flat().join(",");
    const names = new Set([
        ...connectionNames,
        ...connection.split(",").map((name) => name.trim().toLowerCase()),
    ]);
    if (type === "request") {
        names.add("host").add("accept-encoding").add("expect");
    } else if (values.has("content-encoding")) {
        names.add("content-encoding").add("content-length");
    }

    return names;
}

/** Appends one value, leaving out a name or a value that `Headers` refuses. */
function appendHeader(headers: Headers, name: string, value: string): void {
    try {
        headers.append(name, value);
    } catch {
        // Passing a header on must not throw.
    }
}
