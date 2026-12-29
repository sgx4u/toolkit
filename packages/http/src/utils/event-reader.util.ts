import type { ServerSentEventType } from "../types/server-sent-event.type.js";
import { assertPositive } from "./assert-number.util.js";

/** The most characters one event may hold when the caller sets no limit. */
const defaultMaximumEventSize = 10_000_000;

/** Arguments for {@link createEventReader}. */
type CreateEventReaderArgumentsType = {
    /** The export the caller used, named in errors. */
    functionName: string;
    /** The most characters one event may hold. `Infinity` sets no limit. */
    maximumEventSize?: number | undefined;
    /** The last event id of an earlier stream. */
    lastEventId?: string;
};

/** Reads a stream of events piece by piece. */
export type EventReaderType = {
    /** Reads a piece and hands each finished event to `push`. */
    read(
        chunk: string | Uint8Array,
        push: (event: ServerSentEventType) => void,
    ): void;
    /** Reads what is left as a finished line and a finished event. */
    end(push: (event: ServerSentEventType) => void): void;
    /** Forgets everything, the last event id and the retry time too. */
    reset(): void;
    /** The last event id of the finished events. */
    readonly lastEventId: string;
    /** The last `retry` time the stream has sent. */
    readonly retry: number | undefined;
};

/**
 * The parser behind every reader of server-sent events. It reads
 * `text/event-stream` as the HTML standard does.
 *
 * Only the new piece is searched for line ends, so a long line that arrives in
 * small pieces costs no more than a short one.
 *
 * @throws {RangeError} When `maximumEventSize` is not above 0, and from `read` when one event is longer than it.
 */
export function createEventReader({
    functionName,
    maximumEventSize = defaultMaximumEventSize,
    lastEventId = "",
}: CreateEventReaderArgumentsType): EventReaderType {
    assertPositive({
        functionName,
        name: "maximumEventSize",
        value: maximumEventSize,
    });

    let committedId = lastEventId;
    let idBuffer = lastEventId;
    let retry: number | undefined;
    // The byte order mark is removed below, once, for text and bytes alike.
    let decoder = new TextDecoder("utf-8", { ignoreBOM: true });
    let pendingLine = "";
    let dataLines: string[] = [];
    let dataLength = 0;
    let eventName = "";
    let isAtStart = true;
    let isAfterCarriageReturn = false;

    /** Splits a piece of text into lines and reads each finished one. */
    function readText(
        text: string,
        push: (event: ServerSentEventType) => void,
    ): void {
        if (text === "") return;

        let start = 0;
        if (isAtStart) {
            isAtStart = false;
            if (text.startsWith("\uFEFF")) start = 1;
        }
        // The LF of a CR LF pair that was split over two pieces.
        if (isAfterCarriageReturn && text.startsWith("\n")) start = 1;
        isAfterCarriageReturn = false;

        const lineEnd = /[\r\n]/g;
        lineEnd.lastIndex = start;
        for (
            let match = lineEnd.exec(text);
            match !== null;
            match = lineEnd.exec(text)
        ) {
            const line = pendingLine + text.slice(start, match.index);
            pendingLine = "";
            start = match.index + 1;
            if (match[0] === "\r") {
                if (start === text.length) isAfterCarriageReturn = true;
                else if (text[start] === "\n") start += 1;
            }

            lineEnd.lastIndex = start;
            readLine(line, push);
        }

        pendingLine += text.slice(start);
        assertEventSize(pendingLine);
    }

    /** Reads one line: a field, a comment, or the blank line that ends an event. */
    function readLine(
        line: string,
        push: (event: ServerSentEventType) => void,
    ): void {
        assertEventSize(line);
        if (line === "") {
            dispatch(push);
            return;
        }

        // A comment line has an empty field name, so no branch below takes it.
        const colon = line.indexOf(":");
        const field = colon === -1 ? line : line.slice(0, colon);
        let value = colon === -1 ? "" : line.slice(colon + 1);
        if (value.startsWith(" ")) value = value.slice(1);

        if (field === "data") {
            dataLines.push(value);
            dataLength += value.length + 1;
        } else if (field === "event") {
            eventName = value;
        } else if (field === "id") {
            if (!value.includes("\u0000")) idBuffer = value;
        } else if (field === "retry" && /^[0-9]+$/.test(value)) {
            const milliseconds = Number(value);
            if (Number.isSafeInteger(milliseconds)) retry = milliseconds;
        }
    }

    /** Fails when the event so far and this line are longer than the limit. */
    function assertEventSize(line: string): void {
        const size = dataLength + line.length;
        if (size > maximumEventSize) {
            throw new RangeError(
                `${functionName}: an event must be at most ${maximumEventSize} characters, received ${size} or more`,
            );
        }
    }

    /** Ends the event being built and hands it on when it has data. */
    function dispatch(push: (event: ServerSentEventType) => void): void {
        committedId = idBuffer;
        if (dataLines.length > 0) {
            push({
                event: eventName || "message",
                data: dataLines.join("\n"),
                id: committedId,
            });
        }

        dataLines = [];
        dataLength = 0;
        eventName = "";
    }

    /** Gets ready for another stream, keeping the last id and retry time. */
    function restart(): void {
        decoder = new TextDecoder("utf-8", { ignoreBOM: true });
        idBuffer = committedId;
        pendingLine = "";
        dataLines = [];
        dataLength = 0;
        eventName = "";
        isAtStart = true;
        isAfterCarriageReturn = false;
    }

    return {
        read(chunk, push) {
            readText(
                typeof chunk === "string"
                    ? chunk
                    : decoder.decode(chunk, { stream: true }),
                push,
            );
        },
        end(push) {
            readText(decoder.decode(), push);
            if (pendingLine !== "") readLine(pendingLine, push);
            dispatch(push);
            restart();
        },
        reset() {
            committedId = "";
            retry = undefined;
            restart();
        },
        get lastEventId() {
            return committedId;
        },
        get retry() {
            return retry;
        },
    };
}
