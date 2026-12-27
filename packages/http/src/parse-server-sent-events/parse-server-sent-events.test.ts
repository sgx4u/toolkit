import { describe, expect, it } from "vitest";
import { createServerSentEventParser } from "../create-server-sent-event-parser/create-server-sent-event-parser.js";
import { parseServerSentEvents } from "./parse-server-sent-events.js";

/** An event with the default name and no id, unless given. */
const event = (data: string, more: { event?: string; id?: string } = {}) => ({
    event: "message",
    id: "",
    data,
    ...more,
});

/** A stream that uses every rule of the format, with multi-byte characters. */
const sample =
    "\uFEFF: hello\r\ndata: héllo 👩‍🚀\r\ndata:two\r\n\r\n" +
    "event: add\rid: 7\rdata:  spaced\r\r" +
    "retry: 20\n\ndata\nunknown: 1\n\n" +
    "id: 8\n\ndata: 日本\r\n\ndata: cut";

const sampleEvents = [
    event("héllo 👩‍🚀\ntwo"),
    event(" spaced", { event: "add", id: "7" }),
    event("", { id: "7" }),
    event("日本", { id: "8" }),
];

describe("parseServerSentEvents", () => {
    it.each([
        ["one event", "data: a\n\n", [event("a")]],
        ["CR LF", "data: a\r\n\r\n", [event("a")]],
        ["CR", "data: a\r\r", [event("a")]],
        ["mixed line ends", "data: a\r\n\n", [event("a")]],
        ["several data lines", "data: a\ndata: b\n\n", [event("a\nb")]],
        ["empty data", "data:\n\n", [event("")]],
        ["a field with no colon", "data\ndata\n\n", [event("\n")]],
        ["one space removed", "data:  a\n\n", [event(" a")]],
        ["a colon in the value", "data: a: b\n\n", [event("a: b")]],
        ["comments", ": ping\n\n:\ndata: a\n\n", [event("a")]],
        ["an unknown field", "foo: 1\nData: x\ndata: a\n\n", [event("a")]],
        ["no data", "event: x\n\ndata: a\n\n", [event("a")]],
        ["no blank line", "data: a\n", []],
        ["empty text", "", []],
        ["only a byte order mark", "\uFEFF", []],
        ["one byte order mark", "\uFEFFdata: a\n\n", [event("a")]],
        ["a second byte order mark", "\uFEFF\uFEFFdata: a\n\n", []],
        [
            "an id that lasts",
            "id: 1\ndata: a\n\ndata: b\n\n",
            [event("a", { id: "1" }), event("b", { id: "1" })],
        ],
        [
            "an id that is cleared",
            "id: 1\ndata: a\n\nid\ndata: b\n\n",
            [event("a", { id: "1" }), event("b")],
        ],
        ["an id with NUL", "id: a\u0000b\ndata: a\n\n", [event("a")]],
    ])("reads %s", (_name, text, expected) => {
        expect(parseServerSentEvents(text)).toEqual(expected);
    });

    it("reads the sample", () => {
        expect(parseServerSentEvents(sample)).toEqual(sampleEvents);
    });

    it("gives the same events for every way to cut the bytes in two or three", () => {
        const bytes = new TextEncoder().encode(sample);
        for (let first = 0; first <= bytes.length; first += 1) {
            for (let second = first; second <= bytes.length; second += 1) {
                const parser = createServerSentEventParser();
                const events = [
                    ...parser.feed(bytes.subarray(0, first)),
                    ...parser.feed(bytes.subarray(first, second)),
                    ...parser.feed(bytes.subarray(second)),
                ];
                expect(events).toEqual(sampleEvents);
            }
        }
    });

    it("gives the same events byte by byte and character by character", () => {
        const byteParser = createServerSentEventParser();
        const bytes = Array.from(new TextEncoder().encode(sample), (byte) =>
            byteParser.feed(Uint8Array.of(byte)),
        ).flat();
        const textParser = createServerSentEventParser();
        const characters = sample
            .split("")
            .flatMap((character) => [
                ...textParser.feed(character),
                ...textParser.feed(""),
            ]);

        expect(bytes).toEqual(sampleEvents);
        expect(characters).toEqual(sampleEvents);
    });
});
