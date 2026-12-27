/**
 * The response headers an event stream needs.
 *
 * They name the content type, stop caches from storing or changing the body,
 * and tell nginx and proxies like it not to hold the events back. Use them
 * when your server has no web `Response`, such as Express or NestJS.
 *
 * @example
 * SERVER_SENT_EVENT_HEADERS["content-type"] // "text/event-stream; charset=utf-8"
 * @see {@link createServerSentEventResponse} Sets these headers itself.
 * @see {@link createServerSentEventWriter} Writes the body for such a server.
 */
export const SERVER_SENT_EVENT_HEADERS: Readonly<{
    "content-type": string;
    "cache-control": string;
    "x-accel-buffering": string;
}> = /* @__PURE__ */ Object.freeze({
    "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-cache, no-transform",
    "x-accel-buffering": "no",
});
