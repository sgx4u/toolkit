import { describe, expect, it } from "vitest";
import type { ServerSentEventInputType } from "../types/server-sent-event.type.js";
import { createServerSentEventWriter } from "./create-server-sent-event-writer.js";

/** Writes the events through the stream and reads the text. */
function write(events: ServerSentEventInputType[]): Promise<string> {
    const source = new ReadableStream<ServerSentEventInputType>({
        start(controller) {
            for (const event of events) controller.enqueue(event);
            controller.close();
        },
    });
    return new Response(
        source.pipeThrough(createServerSentEventWriter()),
    ).text();
}

describe("createServerSentEventWriter", () => {
    it("writes each event", async () => {
        await expect(
            write([{ data: "a" }, { data: "é", id: "2" }]),
        ).resolves.toBe("data: a\n\nid: 2\ndata: é\n\n");
    });

    it("fails the stream for an event that cannot be written", async () => {
        await expect(write([{ event: "a\nb" }])).rejects.toThrow(RangeError);
    });
});
