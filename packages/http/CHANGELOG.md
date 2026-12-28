# @sgx4u/http

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release: everything for talking over HTTP. The package ships ESM and CommonJS with types and needs Node 22.12 or newer. `@sgx4u/http` runs in browsers, workers and Node, and `@sgx4u/http/node` holds the functions that need Node.
    - Requests: `createFetchClient` sends requests over the platform `fetch` with a base URL, JSON, time limits, safe retries, hooks and a size limit. `createTokenHook` adds a bearer token and refreshes it after a 401, and `readBodyBytes` reads a body up to a size, with progress.
    - Requests to URLs from users: `fetchPublicUrl` fetches a URL from a user or a model without reaching the private network, with checked redirects and limits on size and time. `createPublicLookup` and `parsePublicUrl` give the same checks to a client of your own, and `PublicUrlError` says why a URL was refused.
    - Headers, cookies and statuses: 42 functions, the `HttpError` class and `HTTP_STATUS` for statuses and errors, media types, content negotiation, cookies, caching and ranges, authorization and its challenges, links and proxies, forwarded headers, CORS and a Content Security Policy, retries and rate limits.
    - URLs: 24 functions that build, read, match and check URLs, query strings, path patterns, `data:` and `mailto:` URLs, write share links, find registrable domains from the Public Suffix List, and page an API by cursor.
    - Event streams: 8 functions and the response headers for server-sent events. They parse text, pieces and responses, write events, serve them as a `Response` with keep-alives, replay what a client missed from a channel, and stay connected with a `fetch` client that reconnects.
    - WebSockets: `createWebSocketClient` keeps one connection open. It reconnects with backoff, queues messages while the socket is not open, replaces a silent connection after a heartbeat and closes for good after a final close code.
    - File uploads: `readMultipart` reads a `multipart/form-data` body part by part, with typed fields, file streams and size limits, and `MultipartError` says why a body cannot be read. `createFormData` and `parseFormData` turn an object into a form and back.
