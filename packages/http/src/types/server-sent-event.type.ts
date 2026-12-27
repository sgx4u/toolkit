/** One event read from a `text/event-stream`. */
export type ServerSentEventType = {
    /** The value of the `event` field, or `"message"` when there is none. */
    event: string;
    /** The `data` lines of the event, joined with `\n`. */
    data: string;
    /**
     * The last `id` the stream has sent, on this event or an earlier one. `""`
     * when it has sent none. A client sends it back as `Last-Event-ID`.
     */
    id: string;
};

/** One event to write to a `text/event-stream`. */
export type ServerSentEventInputType = {
    /**
     * The payload. Each line of it becomes one `data` line, and every line end
     * is read back as `\n`. Without it the reader gets no event.
     */
    data?: string;
    /** The event name. It must have no line break. */
    event?: string;
    /**
     * The event id, which a client sends back as `Last-Event-ID`. It must have
     * no line break and no NUL character. `""` clears the client's last id.
     */
    id?: string;
    /**
     * Milliseconds the client should wait before it reconnects, a whole
     * number of 0 or more.
     */
    retry?: number;
};
