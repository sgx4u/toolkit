<div align="center">
<h1 align="center">⚙️ @sgx4u/http ⚙️</h1>

<h3 align="center">Everything for talking over HTTP: a typed fetch client, headers, cookies and CORS, URLs, event streams, WebSockets, file uploads, and safe requests to URLs from users.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/http` covers the work around HTTP on both sides: calling an API, answering a request, and keeping a stream or a socket open. It builds on what the platform has, such as `fetch`, `URL` and `WebSocket`, and adds the limits, checks and retries that apps otherwise write again and again.

- [Requests](#requests) — a typed client over `fetch`, with time limits, safe retries, token refresh and a size limit.
- [Requests to URLs from users](#requests-to-urls-from-users) — fetch a URL you were given without reaching your own network (`@sgx4u/http/node`).
- [Headers, cookies and statuses](#headers-cookies-and-statuses) — read and write header values, cookies, media types, HTTP errors, caching and CORS.
- [URLs](#urls) — build, read, match, compare and check URLs and query strings.
- [Event streams](#event-streams) — read, write and serve server-sent events, and stay connected to them.
- [WebSockets](#websockets) — one connection that reconnects, queues messages and notices a dead link.
- [File uploads](#file-uploads) — read `multipart/form-data` part by part, with limits.

The rules that hold everywhere are under [Conventions](#conventions).

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/http       # pnpm
npm install @sgx4u/http    # npm
yarn add @sgx4u/http       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). `@sgx4u/http` runs in browsers, workers and Node; `@sgx4u/http/node` holds the functions that need Node. It depends only on other `@sgx4u` packages; one of them, `@sgx4u/validate`, brings `zod` into the install.

<br />

<h2 id="requests">Requests</h2>

`createFetchClient` sends HTTP requests with the platform `fetch`, and gives back checked data or a clear error. `readBodyBytes` reads the body of any response or request up to a size.

<h3 id="requests-usage">💡 Usage</h3>

```ts
import { createFetchClient, createTokenHook } from "@sgx4u/http";

let accessToken = "old";

// A client without the token hook, for the refresh itself.
const auth = createFetchClient({ base: "https://api.example.com" });

const api = createFetchClient({
    base: "https://api.example.com/v1",
    hooks: [
        createTokenHook({
            getToken: () => accessToken,
            refreshToken: async () => {
                accessToken = await auth({
                    path: "/token",
                    method: "POST",
                    parse: (value) => (value as { token: string }).token,
                });
            },
        }),
    ],
});

await api({
    path: "/users/:id",
    pathParameters: { id: "7" },
    query: { expand: "team" },
});
// GET https://api.example.com/v1/users/7?expand=team, the JSON as `unknown`

await api({ path: "/users", method: "POST", json: { name: "Ada" } });
```

Pass a schema to get a typed value: `parse: User.parse`, or any function that checks the value and returns it. There is no `api<User>()` cast, because a cast checks nothing.

To handle a failure as a value, wrap the call in `attemptAsync` of `@sgx4u/error`. To tell failures apart, use `isHttpError` and `isNetworkError`, and `isTimeoutError` and `isAbortError` of `@sgx4u/async`.

<h3 id="requests-conventions">📏 Conventions</h3>

- **Checked or `unknown`.** JSON is `unknown` until `parse` returns it typed.
- **A refused status rejects.** The `HttpError` has the `status`, `headers` and `details`. Its message names the URL without credentials, query and fragment, and an error of `fetch` that quotes one of these has it cut out. So has the platform's refusal of a header value.
- **Two time limits.** `timeout` is for one try, 30 seconds, and a send that a hook asks for gets it again. `totalTimeout` is for all tries and waits, and is off.
- **Three tries.** `GET`, `HEAD`, `OPTIONS`, `PUT` and `DELETE` are tried again after a retryable status, a network error or a timed-out try. `POST` and `PATCH` only with `isIdempotent: true` or an `Idempotency-Key` header. A stream body is sent once.
- **Never earlier than asked.** A `Retry-After`, or the rate-limit headers of a 429, is waited for in full, plus the backoff. A wait above one minute rejects at once.
- **100 MiB at most.** The body of an accepted response that the client reads is refused above `maximumSize`, counted after decompression. An error body is kept in `details` up to 1 MiB, whatever `maximumSize` is.
- **The client stays on its host.** With `base`, a full URL of another origin is refused.
- **Clear mistakes.** A number out of range, `json` with `body`, or a body with `GET` is a `RangeError`.

<h3 id="requests-redirects">↪️ Redirects and secret headers</h3>

On a redirect to another origin the platform drops `Authorization`, but not a header of your own such as `X-Api-Key`. A client that sends one should set `init: { redirect: "error" }`.

<h3 id="requests-not-included">🚧 What is not included</h3>

Shortcuts such as `api.get`, upload progress, caching and shared calls, cookie jars, proxies, XSRF headers, schema libraries and charsets other than UTF-8. Use `init` or `fetch` for a proxy, a hook for an XSRF header, `parse` for a schema and `@sgx4u/async` to cache. For an event stream, use [`connectServerSentEvents`](#event-streams).

<br />

<h2 id="requests-to-urls-from-users">Requests to URLs from users</h2>

`@sgx4u/http/node` fetches URLs that a user or a model supplied, such as a webhook, a link to preview, an image to import or a page an agent wants to read. It stops server-side request forgery (SSRF): a URL, a redirect or a DNS answer that leads into your own network.

<h3 id="requests-to-urls-from-users-usage">💡 Usage</h3>

```ts
import { fetchPublicUrl, parsePublicUrl } from "@sgx4u/http/node";

const page = await fetchPublicUrl({ url: "https://example.com" });
page.url; // "https://example.com/"

await fetchPublicUrl({ url: "http://169.254.169.254/latest/meta-data" });
// rejects with a PublicUrlError, details.reason "private-address"

parsePublicUrl({ url: "http://0x7f.1/" });
// { success: false, reason: "private-address" }
```

With [`createFetchClient`](#requests), which adds retries (a refused address is not retried). The client sends what `fetch` takes, and `fetchPublicUrl` takes text or bytes, so the adapter lets `Response` turn each body (text, `json`, `URLSearchParams`, `Blob`, `FormData`, bytes or a stream) into bytes with its `content-type`. A stream is read whole into memory before it is sent:

```ts
import { createFetchClient } from "@sgx4u/http";
import { fetchPublicUrl } from "@sgx4u/http/node";

const api = createFetchClient({
    fetch: async (url, init) => {
        const encoded = new Response(init.body, {
            headers: init.headers as Headers,
        });

        return fetchPublicUrl({
            url,
            method: init.method,
            headers: encoded.headers,
            body:
                init.body === undefined
                    ? undefined
                    : new Uint8Array(await encoded.arrayBuffer()),
            signal: init.signal ?? undefined,
        });
    },
});

await api({ path: "https://example.com/", as: "text" }); // the HTML of the page
```

For a client of your own, `createPublicLookup` is the same address check as a `lookup`. It is never asked about an IP address, so check each URL first:

```ts
import https from "node:https";
import { createPublicLookup, parsePublicUrl } from "@sgx4u/http/node";

const agent = new https.Agent({ lookup: createPublicLookup() });
const checked = parsePublicUrl({ url: "https://localhost/" });
if (checked.success) {
    https.get(checked.url, { agent }).on("error", (error) => {
        // PublicUrlError, details.reason "private-address"
    });
}
```

<h3 id="requests-to-urls-from-users-conventions">📏 Conventions</h3>

- **Public means public.** The host, and every address its name resolves to, must be globally reachable as `isPublicIp` of `@sgx4u/validate` says. `168.63.129.16`, Azure's platform endpoint, is refused too. No option allows a private address.
- **Defaults.** Ports 80 and 443, 5 redirects, 10 MiB of body and 30 seconds for the whole call. Each is an argument.
- **A buffered `Response`.** The body is read before the call returns, so one rejection covers every limit.
- **Secrets stay at home.** A redirect to another origin keeps only `accept`, `accept-encoding`, `accept-language`, `user-agent` and, with a resent body, `content-encoding` and `content-type`. A 307 or 308 sends the body there too.
- **One message for end users.** Show the same text for every failure: the difference between a name that does not exist and a refused address reveals internal names.
- **Errors.** A refusal is a `PublicUrlError` with `details.reason`; too large a body is a `ResponseBodyError`; a time limit is a `TimeoutError`; a network failure is Node's own error, which `isNetworkError` recognises. The errors `fetchPublicUrl` makes itself hold no resolved address; Node's own passes through as it is, so it can name the public address that was dialled for a hop. Do not show it to an end user.

<h3 id="requests-to-urls-from-users-limits">🚧 What it does not do</h3>

- No private-address exceptions, proxies, retries, streaming bodies, cookies, caching, HTTP/2 or `FormData`.
- It adds no `content-type` or `user-agent`. Set the ones the server needs.
- It cannot know that a public address is yours. A service of your own that listens on a public address can be fetched; a firewall has to close it.
- A compressed body that ends early gives the bytes it holds, as with `fetch`.
- Allowed hosts, such as a host allowlist, are your rule: pass `isUrlAllowed`.

<br />

<h2 id="headers-cookies-and-statuses">Headers, cookies and statuses</h2>

These functions handle the data around an HTTP request: statuses and errors, media types, content negotiation, cookies, caching and ranges, authorization, CORS and a Content Security Policy, retries and rate limits, and the client's address and browser. They send nothing, so they work with any client and any server.

<h3 id="headers-cookies-and-statuses-usage">💡 Usage</h3>

```ts
import {
    formatSetCookieHeader,
    getRateLimitReset,
    HttpError,
    negotiateContentType,
    parseCookieHeader,
    toProblemDetails,
} from "@sgx4u/http";

parseCookieHeader("theme=dark; id=a1");
// { theme: "dark", id: "a1" }

formatSetCookieHeader({ name: "id", value: "a1", path: "/", isHttpOnly: true });
// "id=a1; Path=/; HttpOnly"

negotiateContentType({
    header: "text/html",
    supported: ["application/json", "text/html"],
});
// "text/html"

toProblemDetails(new HttpError({ status: 404, message: "No such user" }));
// { title: "Not Found", detail: "No such user", status: 404 }

getRateLimitReset({ headers: { "retry-after": "2" } });
// 2000
```

<h3 id="headers-cookies-and-statuses-conventions">📏 Conventions</h3>

- **Nothing is mutated, and nothing throws.** No function changes its input, and every list or object it makes is a separate one.
- **The value, not the header.** A function takes the text after the colon. One that reads several headers takes a `Headers` object or a plain record.
- **Bad input gives `undefined`.** A header that cannot be read gives `undefined`, and in a list, such as `Link` or `Accept`, a bad entry is skipped.
- **A writer refuses what would break a header.** It gives `undefined` for a name or a value with a line break or a character that the header cannot hold there, so data cannot add a header, an attribute or a directive.
- **Waits are milliseconds.** `getRetryAfter` and `getRateLimitReset` give milliseconds, or `undefined`. A server may ask for more than the 2147483647 ms (about 24.8 days) that `setTimeout` holds, so cap the wait before you pass it to a timer.

<br />

<h2 id="urls">URLs</h2>

These functions do the URL work apps repeat: joining a base and a path, reading and changing a query string, matching `/users/:id`, comparing URLs, grouping them by site, keeping `javascript:` out of a link, writing share links and writing a `data:` URL. They build on the platform's `URL`.

<h3 id="urls-usage">💡 Usage</h3>

```ts
import {
    buildUrl,
    getRegistrableDomain,
    matchPathPattern,
    matchesUrlPattern,
    normalizeUrl,
    parseQueryString,
    sanitizeUrl,
    setQueryParameters,
} from "@sgx4u/http";

buildUrl({
    base: "https://api.example.com/v1/",
    path: "/users/:id",
    pathParameters: { id: "a/b" },
    query: { page: 2 },
});
// "https://api.example.com/v1/users/a%2Fb?page=2"

setQueryParameters({ url: "/search?q=a%20b&page=1", parameters: { page: 2 } });
// "/search?q=a%20b&page=2"

parseQueryString({ text: "filter[status]=open", nested: "bracket" });
// { filter: { status: "open" } }

matchPathPattern({ pattern: "/users/:id", path: "/users/42?tab=1" });
// { id: "42" }

normalizeUrl("HTTPS://Example.com:443/a/./b/../c?b=2&a=1");
// "https://example.com/a/c?a=1&b=2"

sanitizeUrl("JavaScript:alert(1)");
// "about:blank"

getRegistrableDomain("https://shop.example.co.uk/a");
// "example.co.uk"

matchesUrlPattern({
    url: "https://evil-example.com/",
    patterns: ["https://*.example.com"],
});
// false
```

An API that pages by cursor asks its database for one row more than a page holds:

```ts
import { createCursorPage, parseCursor } from "@sgx4u/http";

const page = createCursorPage({
    items: [{ id: 3 }, { id: 2 }, { id: 1 }], // asked for 2 + 1 rows
    pageSize: 2,
    getCursor: ({ id }) => ({ id }),
});
page.items; // [{ id: 3 }, { id: 2 }]
parseCursor(page.nextCursor); // { id: 2 }, to load the rows after it
```

<h3 id="urls-conventions">📏 Conventions</h3>

- **Relative references work.** `/search?q=1`, `#top` and `//host/path` are read, and written back relative. Only `createShareLink`, `matchesUrlPattern` and `parseDataUrl` need a full URL. `parseVideoUrl` also reads a link without `https://`, and `getRegistrableDomain` needs a host, so a relative path gives `undefined`.
- **A host with a port is a host.** `localhost:3000` is not read as the scheme `localhost`, except by the safety checks and `isExternalUrl`, which follow what a browser does with it in a link.
- **A bad URL does not throw.** A reader gives `undefined`, a check gives `false` and `sanitizeUrl` gives `about:blank`. A function that edits or joins text returns text. `createShareLink` is the exception: its `url` is your own page, so a wrong one is a `RangeError`.
- **A wrong argument is a clear error.** A bad pattern, a missing path parameter, a limit of 0 or an `origin` that is not a URL throws a `RangeError`.
- **Editing keeps the rest.** `setQueryParameters` and `removeTrackingParameters` leave the text of every other parameter alone, so `%20` does not turn into `+`.
- **The public suffix list is a copy.** `getRegistrableDomain` is as current as the version you installed. Its data is about 35 kB compressed, and only its imports carry it.

<h3 id="urls-sources">📚 Data and sources</h3>

`getRegistrableDomain` reads a copy of the [Public Suffix List](https://publicsuffix.org), kept by Mozilla and its contributors under the [Mozilla Public License 2.0](https://mozilla.org/MPL/2.0/), in the version of 22 December 2026. The comments are removed, names are written in punycode and the rules are grouped; the file, [`public-suffixes.data.ts`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/data/public-suffixes.data.ts), holds its notice. The rest of the package is MIT.

A suffix added to the list after that date is not known, so two sites under it count as one until the package is updated.

<br />

<h2 id="event-streams">Event streams</h2>

This topic covers both ends of [server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html): parse a `text/event-stream`, write one, serve it as a `Response`, send one set of events to many clients, and keep a stream open with `fetch`, reconnecting when it breaks.

<h3 id="event-streams-usage">💡 Usage</h3>

A server that sends events, and gives a client that comes back what it missed:

```ts
import {
    createServerSentEventChannel,
    createServerSentEventResponse,
} from "@sgx4u/http";
import type { ServerSentEventInputType } from "@sgx4u/http";

const channel = createServerSentEventChannel();

function handleRequest(request: Request): Response {
    const events = channel.subscribe({
        lastEventId: request.headers.get("last-event-id") ?? undefined,
        signal: request.signal,
    });
    return createServerSentEventResponse({
        // Events the client missed may be gone: tell it to load them again.
        events: events.hasMissedEvents ? resetFirst(events) : events,
        signal: request.signal,
        onError: (error) => console.error(error),
    });
}

async function* resetFirst(
    events: AsyncIterable<ServerSentEventInputType>,
): AsyncGenerator<ServerSentEventInputType> {
    yield { event: "reset", data: "" };
    yield* events;
}

channel.publish({ event: "price", data: JSON.stringify({ total: 42 }) });
```

A client that stays connected:

```ts
import { connectServerSentEvents } from "@sgx4u/http";

for await (const { event, data } of connectServerSentEvents({
    url: "https://api.example.com/events",
    headers: { authorization: `Bearer ${token}` },
    idleTimeout: 45_000,
})) {
    console.log(event, data);
}
```

The answer of a `POST`, read once:

```ts
import { readServerSentEvents } from "@sgx4u/http";

const response = await fetch(url, { method: "POST", body });
for await (const { data } of readServerSentEvents({ source: response })) {
    console.log(data);
}
```

<h3 id="event-streams-conventions">📏 Conventions</h3>

- **The standard decides what is an event.** An event ends at a blank line, so what a stream ends without closing is dropped. `flush` of the parser gives it to you if your server needs that.
- **Line ends in data become `\n`.** A CR LF or a CR that you send comes back as `\n`.
- **Reconnects are on for `GET` only.** Sending another request again can repeat paid or unsafe work, so you turn it on with `isReconnectEnabled`.
- **A response that is not an event stream is an error.** The error carries the status and the response, so you can read what the server said.
- **A wrong argument throws.** A number or option out of range is a `RangeError`. A header or method that cannot be sent, or an address that is not `http:`, `https:`, `data:` or `blob:`, is a `TypeError`.
- **One event has a size limit.** The piece parser, the reader and the client hold at most 10,000,000 characters for one event, or `maximumEventSize`. `parseServerSentEvents` takes a text that is already in memory and has no limit.
- **A channel needs a different id for each event.** It makes them when you give none.

<br />

<h2 id="websockets">WebSockets</h2>

`createWebSocketClient` keeps one WebSocket connection open, for live feeds, chat, dashboards and other clients that must survive a dropped network. It runs on the built-in `WebSocket` or on a socket you make, such as one of the `ws` package.

It is a client only, and **it does not promise delivery**: a message handed to a socket that then drops is lost.

<h3 id="websockets-usage">💡 Usage</h3>

```ts
import { createWebSocketClient } from "@sgx4u/http";

const client = createWebSocketClient({
    url: async () => `wss://api.example.com/live?token=${await getToken()}`,
    parse: (data): unknown => JSON.parse(String(data)),
    serialize: (message: { text: string }) => JSON.stringify(message),
});

client.on("message", (message) => console.log(message));
client.on("disconnect", ({ code, reconnect }) => console.log(code, reconnect));

client.getState(); // "connecting"
client.send({ text: "hi" }); // true, queued until open
client.close();
client.send({ text: "hi" }); // false
```

`getToken` is your own function. Each connection calls it again, so a reconnect has a fresh token.

With a heartbeat, a connection that stays silent is replaced without waiting for its close event. Browsers cannot send protocol pings, so **your server must answer the message** with any message of its own:

```ts
const client = createWebSocketClient({
    url: "wss://api.example.com/live",
    getHeartbeat: () => "ping",
    parse: (data) => (data === "pong" ? undefined : data),
});
```

Headers need a socket that takes them, such as the one of `ws` in Node:

```ts
import WebSocket from "ws";

const client = createWebSocketClient({
    url: "wss://api.example.com/live",
    createSocket: ({ url, protocols }) =>
        new WebSocket(url, protocols, {
            headers: { authorization: `Bearer ${token}` },
        }),
});
```

In React, the state is read with `useSyncExternalStore`:

```ts
const state = useSyncExternalStore(
    (notify) => client.on("state", notify),
    client.getState,
);
```

<h3 id="websockets-conventions">📏 Conventions</h3>

- **States.** `connecting`, `open`, `waiting` (between two connections) and `closed`, which is final.
- **Reconnecting.** The wait before attempt `n` is between half and all of `baseDelay * 2 ** (n - 1)`, at most `maximumDelay`. The count starts again after a connection has stayed open for 5 seconds, not as soon as it opens, so a server that accepts and then closes is not hammered. In a browser an `online` event ends a wait early. A socket that cannot be made, for example for a bad address from a `url` function, closes the client at once.
- **Final codes.** 1002, 1003, 1007, 1008, 1010 and 3003 close the client. Every other code is tried again, 1000 included, because servers use it for idle limits. `shouldReconnect` changes this.
- **A refused handshake is 1006.** A browser cannot see a 401. To refuse a client for good, the server accepts and then closes with 3003 or 1008.
- **Queue.** Up to 1000 messages wait while the socket is not open. `send` returns `false` when a message is not taken; nothing queued is pushed out. What `open` listeners send goes before the queue, so authentication goes first. A listener that awaits something first, such as a token, sends after the queue.
- **Messages.** `serialize` runs inside `send`. The types require it unless your messages are text or bytes. Without it, do not change a buffer that may still be queued. What `parse` throws is emitted as `invalidMessage`; without a listener the message is dropped.
- **Listeners.** A listener that throws is reported as an uncaught error and the client goes on. Events reach every listener in the order they happened: those that a listener causes with `close` or `reconnect` come after all listeners got the current one. A closed client has no listeners left.
- **Errors.** A duration or a count out of range throws a `RangeError`. A bad `url` that is a text or a `URL` throws what the socket constructor throws. Later failures arrive as `disconnect`.
- **Older browsers** accept only `ws:` and `wss:` addresses.

<br />

<h2 id="file-uploads">File uploads</h2>

`readMultipart` reads a `multipart/form-data` upload part by part, without holding files in memory. It takes a `Request`, a `Response`, a Node request, a stream or bytes, and imports nothing from Node. It only reads: `FormData` writes such bodies. For a small form, `parseFormData` turns the `FormData` of `request.formData()` into an object, and `createFormData` makes one from an object.

<h3 id="file-uploads-usage">💡 Usage</h3>

```ts
import { readMultipart } from "@sgx4u/http";

const form = new FormData();
form.append("title", "Hello");
form.append("photo", new File(["abc"], 'my "cat".txt', { type: "text/plain" }));

for await (const part of readMultipart({ source: new Response(form) })) {
    if (part.type === "field") {
        part.value; // "Hello"
    } else {
        part.filename; // 'my "cat".txt'
        await new Response(part.stream).text(); // "abc"
    }
}
```

Bytes with no headers of their own take the `contentType`:

```ts
import { MultipartError, readMultipart } from "@sgx4u/http";

const source = new TextEncoder().encode(
    '--b\r\nContent-Disposition: form-data; name="a"\r\n\r\nabc\r\n--b--',
);
const contentType = "multipart/form-data; boundary=b";

await readMultipart({ source, contentType }).next();
// { done: false, value: { type: "field", name: "a", value: "abc", mimeType: "text/plain",
//   headers: { "content-disposition": 'form-data; name="a"' } } }

try {
    await readMultipart({ source, contentType, maximumFieldSize: 2 }).next();
} catch (error) {
    if (MultipartError.is(error)) error.details;
    // { reason: "too-large", limit: "maximumFieldSize", maximum: 2, name: "a" }
}
```

#### Forms and objects

```ts
import { createFormData, parseFormData } from "@sgx4u/http";

const formData = createFormData({
    values: { name: "Ada", tag: ["x", "y"], address: { city: "Pune" } },
    nested: "bracket",
});
parseFormData({ formData, nested: "bracket" });
// { name: "Ada", tag: ["x", "y"], address: { city: "Pune" } }
```

#### Saving uploads in a Node server

The loop streams each file to disk. A file name comes from the sender, so the path here does not use it. After an error, remove the files of the request.

```ts
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { finished, pipeline } from "node:stream/promises";
import { MultipartError, readMultipart } from "@sgx4u/http";

const statuses = {
    "too-large": 413,
    "content-type": 415,
    malformed: 400,
    incomplete: 400,
};

createServer(async (request, response) => {
    const saved: string[] = [];
    try {
        for await (const part of readMultipart({
            source: request,
            maximumFileSize: 10 * 1024 * 1024,
        })) {
            if (part.type === "file") {
                const path = join(tmpdir(), randomUUID());
                saved.push(path);
                // As a Node stream, so that the file is closed before an error
                // is thrown and `rm` finds it.
                await pipeline(
                    Readable.fromWeb(
                        part.stream as Parameters<typeof Readable.fromWeb>[0],
                    ),
                    createWriteStream(path),
                );
            }
        }
        response.end("saved");
    } catch (error) {
        await Promise.all(saved.map((path) => rm(path, { force: true })));
        const status = MultipartError.is(error)
            ? statuses[error.details.reason]
            : 500;
        // A client that is still sending may get a reset instead of the
        // status, so the rest of the request is read and dropped first.
        request.resume();
        await finished(request).catch(() => {});
        response.writeHead(status, { connection: "close" }).end();
    }
}).listen(3000);
```

In a handler that gets a `Request`, such as a route handler or a worker, pass it as `source`. For a small file that should be in memory, `readBodyBytes({ body: new Response(part.stream), maximumSize })` reads it. `toFilename` of `@sgx4u/string` makes a safe file name, and `detectFileType` of `@sgx4u/file` tells what a file really is.

<h3 id="file-uploads-conventions">📏 Conventions</h3>

- **Read a file before the next part.** Its stream reads the source only when it is asked for bytes. When the next part is asked for, or the loop is left, an unfinished stream fails with a `RangeError`. So collecting the parts first and reading them later does not work.
- **A limit is an error, never a cut.** Each limit may be reached, not passed. The limits also apply to files you skip.
- **A body error is a `MultipartError`.** Its `details.reason` is `too-large`, `content-type`, `malformed` or `incomplete`. It fails the loop and the open file stream, so a cut-off body is never a short file.
- **The source is closed** when the loop is left, on an error and on an abort: a web stream is cancelled, a Node stream destroyed. The loop does not wait for that to finish. A Node server request is left unread instead of destroyed, so that the server can still answer. A client that is still sending gets that answer reliably only after the server has read the rest, as in the example above. After a `signal` abort, answer at once instead: the rest of a stalled upload may never come. A content type that is not `multipart/form-data` leaves the source untouched.
- **A cloned or teed body** is shared. Reading it ends at once, but the sender is told to stop only when the other copy is cancelled too.
- **An async iterable that is not a stream** may close only after a read that is under way.
- **End a stalled reading with `signal`.** `return()` while the next part is awaited waits for the source, as with any async generator.
- **A mistake of the caller is a `RangeError`:** a negative or `NaN` limit, a `Request`, `Response` or Node stream that was already read, a source that is locked, or a string chunk.

| Limit               | Default  |
| ------------------- | -------- |
| `maximumFileSize`   | no limit |
| `maximumFieldSize`  | 1 MiB    |
| `maximumTotalSize`  | 100 MiB  |
| `maximumParts`      | 1000     |
| `maximumHeaderSize` | 16 KiB   |

`maximumTotalSize` bounds a file too. A message that declares a larger `Content-Length` is refused before it is read.

<h3 id="file-uploads-what-is-read">🧾 What is read</h3>

- Line ends must be CRLF, as browsers and curl write them.
- Part headers are read as UTF-8. A field is decoded by the `charset` of its part, else as UTF-8, where bytes that are not text become `U+FFFD`. A BOM and the line ends stay.
- A part is a file when it has a `filename` or its `Content-Type` is `application/octet-stream`. A `Content-Type` that cannot be parsed gives that `mimeType` but does not make a file. The empty file that a browser sends for a file input with nothing chosen is left out, but counts as a part.
- In a name, `\"` is `"` and `\\` is `\`, as `curl --form-escape` writes them, and `%22`, `%0D` and `%0A` are decoded, as browsers write them. So a name in which someone typed `%22` reads with a `"`, and two backslashes read as one.
- A readable `filename*` wins over `filename`. Paths are kept.
- Refused as `malformed`: a part without a `form-data` disposition and a `name`, a header line without a colon, a quoted name that does not close, text after a quoted value (as with the unescaped quote in `filename="a "b".txt"`), a `;` in a value without quotes (as in `filename=a;b.txt`), a `charset` that the runtime's `TextDecoder` does not know, and a `Content-Transfer-Encoding` other than `7bit`, `8bit` or `binary`.
- Not read: a `multipart/mixed` part inside a form (it is one file or field), the `_charset_` field, compressed request bodies and other `multipart/*` types.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for every topic. What differs is under the topic.

- **One named export per function.** The package has no side effects, so a bundler keeps only what you import.
- **Your input is never changed.** A stream or a body that you pass is read, so it can be used only once.
- **The types are the contract.** A function takes what its types say and does not check the type of an argument at run time. Check data that has no type yet, such as parsed JSON, before the call.
- **A wrong argument is a clear error.** A number out of range or options that contradict each other give a `RangeError`, not a wrong result. The functions for headers, cookies and statuses never throw: they give `undefined`.
- **Waits and time limits are milliseconds, sizes are bytes.** A value that a header holds in seconds, such as `Max-Age`, stays in seconds, and the limit for one event of an event stream is in characters.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/FUNCTIONS.md) lists all 90 in one table; `pnpm functions` writes it and these lines.

<h3 id="requests-functions">Requests</h3>

- [`createFetchClient`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-fetch-client/create-fetch-client.ts) — Creates a client over `fetch` that returns checked data or a clear error.
- [`createTokenHook`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-token-hook/create-token-hook.ts) — Creates a hook that sends a bearer token and replaces it after a 401.
- [`readBodyBytes`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/read-body-bytes/read-body-bytes.ts) — Reads the whole body of a response or a request, up to a size.
- [`ResponseBodyError`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/response-body-error/response-body-error.ts) — The error for a body that cannot be used: it is larger than the limit, or it was asked for as JSON and is not.

<h3 id="requests-to-urls-from-users-functions">Requests to URLs from users</h3>

Import these from `@sgx4u/http/node`.

- [`fetchPublicUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/fetch-public-url/fetch-public-url.ts) — Fetches a URL from a user or a model without reaching the private network.
- [`createPublicLookup`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-public-lookup/create-public-lookup.ts) — Creates a `lookup` for a connection that refuses every name with an address that is not public.
- [`parsePublicUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-public-url/parse-public-url.ts) — Checks a URL without resolving its host. Success does not mean that the host is public: a name can resolve to a private address.
- [`PublicUrlError`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/public-url-error/public-url-error.ts) — The error for a URL or a response that is refused.

<h3 id="headers-cookies-and-statuses-functions">Headers, cookies and statuses</h3>

<h4 id="headers-cookies-and-statuses-statuses-and-errors">Statuses, methods and errors</h4>

Name a status, shape an error and keep headers.

- [`HTTP_STATUS`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/constants/http-status.constant.ts) — The registered HTTP status codes by name.
- [`HttpError`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/http-error/http-error.ts) — An error for an HTTP answer, with its `status`, `statusText`, `headers` and `details`.
- [`getStatusText`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-status-text/get-status-text.ts) — Returns the reason phrase of a status code, such as `Not Found` for 404.
- [`headersToObject`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/headers-to-object/headers-to-object.ts) — Turns headers into a plain object, keeping repeated values.
- [`isHttpError`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-http-error/is-http-error.ts) — Tells whether a value is an `HttpError`, also one from another copy of the package or another realm.
- [`toProblemDetails`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/to-problem-details/to-problem-details.ts) — Writes an error as an RFC 9457 problem details object.
- [`parseProblemDetails`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-problem-details/parse-problem-details.ts) — Reads a problem details body (RFC 9457), or returns `undefined`.
- [`isIdempotentMethod`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-idempotent-method/is-idempotent-method.ts) — Tells whether a request of this method may be sent again with the same effect.

<h4 id="headers-cookies-and-statuses-media-types">Media types</h4>

Read a media type and map it to a file name.

- [`parseContentType`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-content-type/parse-content-type.ts) — Reads a `Content-Type` value: the media type, its suffix, `charset`, `boundary` and every parameter.
- [`getMimeType`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-mime-type/get-mime-type.ts) — Returns the media type for a file name, a path or an extension.
- [`getExtension`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-extension/get-extension.ts) — Returns the usual file extension for a media type, without the dot.
- [`isJsonMimeType`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-json-mime-type/is-json-mime-type.ts) — Tells whether a media type holds JSON.
- [`isTextMimeType`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-text-mime-type/is-text-mime-type.ts) — Tells whether a media type is text, so a body of it can be read as a string.
- [`getMimeCategory`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-mime-category/get-mime-category.ts) — Returns the group of a media type: `image`, `video`, `audio`, `text`, `font`, `document`, `archive` or `other`.

<h4 id="headers-cookies-and-statuses-negotiation">Content negotiation</h4>

Pick what to send, and name a download.

- [`parseAcceptHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-accept-header/parse-accept-header.ts) — Reads an `Accept` header as media ranges, best first.
- [`negotiateContentType`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/negotiate-content-type/negotiate-content-type.ts) — Picks the best media type a server offers for an `Accept` header.
- [`parseAcceptLanguage`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-accept-language/parse-accept-language.ts) — Reads an `Accept-Language` header as language ranges, highest quality first.
- [`negotiateLanguage`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/negotiate-language/negotiate-language.ts) — Picks the best supported language for an `Accept-Language` header.
- [`parseContentDisposition`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-content-disposition/parse-content-disposition.ts) — Reads a `Content-Disposition` value: the disposition and the file name.
- [`formatContentDisposition`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-content-disposition/format-content-disposition.ts) — Writes a `Content-Disposition` value for a download.

<h4 id="headers-cookies-and-statuses-cookies">Cookies</h4>

Read and write cookies.

- [`parseCookieHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-cookie-header/parse-cookie-header.ts) — Reads the cookies of a request `Cookie` header as an object.
- [`parseSetCookieHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-set-cookie-header/parse-set-cookie-header.ts) — Reads one `Set-Cookie` value: the name, the value and the attributes.
- [`formatSetCookieHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-set-cookie-header/format-set-cookie-header.ts) — Writes a `Set-Cookie` value.

<h4 id="headers-cookies-and-statuses-caching">Caching and ranges</h4>

Keep a response as long as it allows, and answer conditional and partial requests.

- [`parseCacheControl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-cache-control/parse-cache-control.ts) — Reads the directives of a `Cache-Control` header as typed fields.
- [`formatCacheControl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-cache-control/format-cache-control.ts) — Writes a `Cache-Control` value from typed directives.
- [`getCacheLifetime`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-cache-lifetime/get-cache-lifetime.ts) — Returns how many more milliseconds a response may be reused, from its `Cache-Control`, `Expires`, `Date`, `Age` and `Vary` headers.
- [`isFreshRequest`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-fresh-request/is-fresh-request.ts) — Tells whether the client's copy is current, so a `GET` or `HEAD` can be answered with 304 and no body.
- [`parseRangeHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-range-header/parse-range-header.ts) — Returns the byte ranges a `Range` header asks for in a body of a known size.

<h4 id="headers-cookies-and-statuses-authorization-links-and-proxies">Authorization, links and proxies</h4>

Read credentials and challenges, links and what proxies report, and pass headers on as a proxy.

- [`parseAuthorizationHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-authorization-header/parse-authorization-header.ts) — Reads an `Authorization` value: the scheme and the credentials.
- [`parseWwwAuthenticateHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-www-authenticate-header/parse-www-authenticate-header.ts) — Reads the challenges of a `WWW-Authenticate` or `Proxy-Authenticate` value, in order.
- [`parseLinkHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-link-header/parse-link-header.ts) — Reads an HTTP `Link` header (RFC 8288) as a list of links, in order.
- [`formatLinkHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-link-header/format-link-header.ts) — Writes a `Link` header from a list of links.
- [`parseForwardedHeader`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-forwarded-header/parse-forwarded-header.ts) — Reads the hops of a `Forwarded` header (RFC 7239), the client's end first.
- [`getClientIpAddress`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-client-ip-address/get-client-ip-address.ts) — Returns the IP address of the client, as your own proxies report it.
- [`getProxyHeaders`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-proxy-headers/get-proxy-headers.ts) — Returns the headers that may be passed on when a server forwards a request or relays a response.
- [`parseUserAgent`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-user-agent/parse-user-agent.ts) — Reads a `User-Agent` header: the browser, the system, the kind of device and whether it is a bot.

<h4 id="headers-cookies-and-statuses-browser-security">Browser security</h4>

Write the headers that limit what a browser allows, and refuse a change that another site sends.

- [`getCorsHeaders`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-cors-headers/get-cors-headers.ts) — Returns the CORS response headers for a request, as a plain object.
- [`getSecurityHeaders`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-security-headers/get-security-headers.ts) — Returns the response headers that protect a web page, as a plain object.
- [`formatContentSecurityPolicy`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-content-security-policy/format-content-security-policy.ts) — Writes a `Content-Security-Policy` value.
- [`isCrossSiteRequest`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-cross-site-request/is-cross-site-request.ts) — Reports whether a browser sent a request that changes data from another site, so the server can refuse it with a 403.

<h4 id="headers-cookies-and-statuses-retries-and-rate-limits">Retries and rate limits</h4>

Tell whether to send a request again, and when.

- [`getRetryAfter`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-retry-after/get-retry-after.ts) — Reads a `Retry-After` value as the milliseconds to wait.
- [`getRateLimitReset`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-rate-limit-reset/get-rate-limit-reset.ts) — Returns the milliseconds the rate-limit headers of a response ask to wait.
- [`isRetryableStatus`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-retryable-status/is-retryable-status.ts) — Reports whether a request that got this HTTP status is worth sending again.
- [`isNetworkError`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-network-error/is-network-error.ts) — Tells whether a thrown value is a failed connection of `fetch`, which a caller may retry.

<h3 id="urls-functions">URLs</h3>

<h4 id="urls-building">Building</h4>

Put a URL together without gluing text.

- [`joinUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/join-url/join-url.ts) — Joins a base and path parts with exactly one slash between them.
- [`buildUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/build-url/build-url.ts) — Builds a URL from a base, a path, a query and a fragment.
- [`withProtocol`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/with-protocol/with-protocol.ts) — Adds a scheme to a host or URL that has none.
- [`createShareLink`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-share-link/create-share-link.ts) — Writes the web address that opens the share page of a service with a link and a message filled in, for a share button or a link in an email.

<h4 id="urls-reading">Reading</h4>

Take a URL apart and ask where it leads.

- [`getPathSegments`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-path-segments/get-path-segments.ts) — Lists the decoded segments of the path of a URL.
- [`isExternalUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-external-url/is-external-url.ts) — Reports whether a link leaves your own site.
- [`getRegistrableDomain`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/get-registrable-domain/get-registrable-domain.ts) — Gives the registrable domain of a URL or a host, such as `example.co.uk`.

<h4 id="urls-query-strings">Query strings</h4>

Read, write and change the part after `?`.

- [`parseQueryString`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-query-string/parse-query-string.ts) — Parses a query string into an object.
- [`formatQueryString`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-query-string/format-query-string.ts) — Writes an object as a query string, without the leading `?`.
- [`setQueryParameters`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/set-query-parameters/set-query-parameters.ts) — Adds, replaces or removes query parameters of a URL.
- [`removeTrackingParameters`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/remove-tracking-parameters/remove-tracking-parameters.ts) — Removes tracking parameters such as `utm_source`, `gclid` and `fbclid`.

<h4 id="urls-patterns">Patterns</h4>

Match paths and URLs, and fill paths in.

- [`matchPathPattern`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/match-path-pattern/match-path-pattern.ts) — Matches a path against a pattern such as `/users/:id` and gives its parameters.
- [`formatPathPattern`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-path-pattern/format-path-pattern.ts) — Fills a path pattern such as `/users/:id` with encoded parameters.
- [`matchesUrlPattern`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/matches-url-pattern/matches-url-pattern.ts) — Reports whether a URL fits one of the patterns of an allowlist.

<h4 id="urls-comparing">Comparing and showing</h4>

One form for code, and one for people.

- [`normalizeUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/normalize-url/normalize-url.ts) — Writes a URL in one canonical form, so URLs that mean the same compare equal.
- [`formatUrlForDisplay`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-url-for-display/format-url-for-display.ts) — Writes a URL short and readable, such as `example.com/docs`.
- [`parseVideoUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-video-url/parse-video-url.ts) — Reads the video that a YouTube or Vimeo address shows, with the address to embed it.

<h4 id="urls-safety">Safety</h4>

Keep script links out of a page.

- [`isSafeUrlScheme`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/is-safe-url-scheme/is-safe-url-scheme.ts) — Reports whether the scheme of a URL is safe to put in a link.
- [`sanitizeUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/sanitize-url/sanitize-url.ts) — Gives a URL that is safe to put in a link, or `about:blank`.

<h4 id="urls-data-and-mail">Data and mail URLs</h4>

Read and write `data:` URLs, and write `mailto:` links.

- [`parseDataUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-data-url/parse-data-url.ts) — Reads the type and the bytes of a `data:` URL.
- [`formatDataUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-data-url/format-data-url.ts) — Writes a `data:` URL from text or bytes.
- [`formatMailtoUrl`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-mailto-url/format-mailto-url.ts) — Writes a `mailto:` URL that opens a ready message.

<h4 id="urls-elsewhere">In other packages</h4>

- `isUrl`, `isSafeRedirectUrl` and `isPublicIp` of `@sgx4u/validate` check a URL, a redirect target and an IP host.
- `redactUrl` of `@sgx4u/security` hides the secrets in a URL.
- `sanitizeHtml` of `@sgx4u/html` applies a scheme rule to every address in HTML.
- `extractUrls` of `@sgx4u/string` finds URLs in text.

<h4 id="urls-cursor-pages">Cursor pages</h4>

Page an API by cursor instead of by page number.

- [`createCursorPage`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-cursor-page/create-cursor-page.ts) — Makes one page of an API that pages by cursor, from one row more than the page holds.
- [`parseCursor`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-cursor/parse-cursor.ts) — Reads a cursor that `createCursorPage` made, with its dates and bigints.

<h3 id="event-streams-functions">Event streams</h3>

<h4 id="event-streams-reading">Reading</h4>

Turn a stream of text or bytes into events.

- [`parseServerSentEvents`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-server-sent-events/parse-server-sent-events.ts) — Parses a whole `text/event-stream` text into its events.
- [`createServerSentEventParser`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-server-sent-event-parser/create-server-sent-event-parser.ts) — Makes a parser for a `text/event-stream` that arrives in pieces.
- [`readServerSentEvents`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/read-server-sent-events/read-server-sent-events.ts) — Reads the events of a response or a stream, one at a time.

<h4 id="event-streams-writing">Writing and serving</h4>

Send events from a server.

- [`formatServerSentEvent`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/format-server-sent-event/format-server-sent-event.ts) — Writes one event as `text/event-stream` text, with the blank line that ends it.
- [`createServerSentEventResponse`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-server-sent-event-response/create-server-sent-event-response.ts) — Makes a `Response` that streams events to the client.
- [`createServerSentEventChannel`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-server-sent-event-channel/create-server-sent-event-channel.ts) — Makes a channel that sends each published event to every subscriber, and gives a client that comes back what it missed.
- [`createServerSentEventWriter`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-server-sent-event-writer/create-server-sent-event-writer.ts) — Makes a `TransformStream` that turns events into the bytes of an event stream.
- [`SERVER_SENT_EVENT_HEADERS`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/constants/server-sent-event-headers.constant.ts) — The response headers an event stream needs.

<h4 id="event-streams-client">Client</h4>

Open a stream and keep it open.

- [`connectServerSentEvents`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/connect-server-sent-events/connect-server-sent-events.ts) — Opens an event stream with `fetch`, yields its events, and reconnects when the connection ends.

<h3 id="websockets-functions">WebSockets</h3>

- [`createWebSocketClient`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-web-socket-client/create-web-socket-client.ts) — Keeps a WebSocket connected: reconnects with backoff, queues messages while offline, and replaces a silent connection after a heartbeat.

<h3 id="file-uploads-functions">File uploads</h3>

- [`createFormData`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/create-form-data/create-form-data.ts) — Puts an object into a new `FormData`, to send fields and files together.
- [`parseFormData`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/parse-form-data/parse-form-data.ts) — Reads a `FormData` into an object, ready for a schema to check.
- [`MultipartError`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/multipart-error/multipart-error.ts) — The error for an upload that cannot be read: a body that is too large, of another content type, badly formed or cut off.
- [`readMultipart`](https://github.com/sgx4u/toolkit/blob/release/http/v1/packages/http/src/read-multipart/read-multipart.ts) — Reads a `multipart/form-data` body part by part, as it arrives.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`, and `node` for `@sgx4u/http/node`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
