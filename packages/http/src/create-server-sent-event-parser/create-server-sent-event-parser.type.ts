import type { ServerSentEventType } from "../types/server-sent-event.type.js";

/** Arguments for {@link createServerSentEventParser}. */
export type CreateServerSentEventParserArgumentsType = {
    /**
     * The most characters one event may hold: its data and the line being
     * read. A number above 0, or `Infinity` for no limit.
     *
     * @defaultValue 10000000
     */
    maximumEventSize?: number;
};

/** A parser fed piece by piece. */
export type ServerSentEventParserType = {
    /**
     * Reads the next piece, text or UTF-8 bytes, and returns the events it
     * finished. A piece may end anywhere, also inside a character.
     */
    feed(chunk: string | Uint8Array): ServerSentEventType[];
    /**
     * Ends the input: reads a last line that has no line end, and returns the
     * event that no blank line has closed. The standard drops that event, so
     * call this only when your server may end without the blank line. The
     * parser then starts a new stream and keeps `lastEventId` and `retry`.
     */
    flush(): ServerSentEventType[];
    /** Forgets everything, `lastEventId` and `retry` too. */
    reset(): void;
    /** The last id of the events that a blank line or `flush` ended, or `""`. */
    readonly lastEventId: string;
    /** The last `retry` time in milliseconds, or `undefined`. */
    readonly retry: number | undefined;
};
