import { describe, expect, it, vi } from "vitest";
import { createServerSentEventChannel } from "./create-server-sent-event-channel.js";
import type { ServerSentChannelSubscriptionType } from "./create-server-sent-event-channel.type.js";

/** Reads the data of every event until the subscription ends. */
async function readData(
    subscription: ServerSentChannelSubscriptionType,
): Promise<(string | undefined)[]> {
    const data: (string | undefined)[] = [];
    for await (const event of subscription) data.push(event.data);
    return data;
}

/** A closed channel with events 1 to `count`, each with its id as data. */
function closedChannel(count: number, historySize?: number) {
    const channel = createServerSentEventChannel(
        historySize === undefined ? {} : { historySize },
    );
    for (let id = 1; id <= count; id += 1) {
        channel.publish({ data: `${id}`, id: `${id}` });
    }
    channel.close();
    return channel;
}

describe("createServerSentEventChannel", () => {
    it("sends each event to every subscriber", async () => {
        const channel = createServerSentEventChannel();
        channel.publish({ data: "before" });
        const first = readData(channel.subscribe());
        const second = readData(channel.subscribe());
        channel.publish({ data: "a" });
        channel.publish({ data: "b" });
        channel.close();

        await expect(first).resolves.toEqual(["a", "b"]);
        await expect(second).resolves.toEqual(["a", "b"]);
    });

    it("gives ids that differ between channels and leaves the event alone", async () => {
        const channel = createServerSentEventChannel();
        const event = Object.freeze({ data: "a", event: "add" });
        const subscription = channel.subscribe();
        const first = channel.publish(event);

        expect(first).toMatch(/^[a-z0-9]+-1$/);
        expect(channel.publish(event)).toBe(first.replace(/1$/, "2"));
        expect(createServerSentEventChannel().publish(event)).not.toBe(first);
        await expect(subscription.next()).resolves.toEqual({
            done: false,
            value: { data: "a", event: "add", id: first },
        });
    });

    it.each([
        ["no id", undefined, [], false],
        ["a kept id", "3", ["4", "5"], false],
        ["the newest id", "5", [], false],
        ["the last dropped id", "2", ["3", "4", "5"], false],
        ["a dropped id", "1", ["3", "4", "5"], true],
        ["an unknown id", "abc", ["3", "4", "5"], true],
        ["an empty id", "", ["3", "4", "5"], true],
    ])(
        "replays for %s",
        async (_name, lastEventId, expected, hasMissedEvents) => {
            const subscription = closedChannel(5, 3).subscribe({
                lastEventId,
            });
            expect(subscription.hasMissedEvents).toBe(hasMissedEvents);
            await expect(readData(subscription)).resolves.toEqual(expected);
        },
    );

    it("knows an id as a server reads it from the header", async () => {
        const channel = createServerSentEventChannel({ historySize: 1 });
        channel.publish({ data: "a", id: "é" });
        channel.publish({ data: "b", id: "ü" });
        channel.close();

        const fromDropped = channel.subscribe({ lastEventId: "\u00c3\u00a9" });
        const fromKept = channel.subscribe({ lastEventId: "\u00c3\u00bc" });
        expect(fromDropped.hasMissedEvents).toBe(false);
        expect(fromKept.hasMissedEvents).toBe(false);
        await expect(readData(fromDropped)).resolves.toEqual(["b"]);
        await expect(readData(fromKept)).resolves.toEqual([]);
    });

    it("has missed nothing for an empty id while all is kept", () => {
        const subscription = closedChannel(3).subscribe({ lastEventId: "" });
        expect(subscription.hasMissedEvents).toBe(false);
    });

    it("keeps 1000 events by default and all with Infinity", async () => {
        await expect(
            readData(closedChannel(1500).subscribe({ lastEventId: "" })),
        ).resolves.toHaveLength(1000);
        await expect(
            readData(
                closedChannel(3000, Infinity).subscribe({ lastEventId: "" }),
            ),
        ).resolves.toHaveLength(3000);
    });

    it("keeps nothing with a history of 0", async () => {
        const subscription = closedChannel(2, 0).subscribe({
            lastEventId: "1",
        });
        expect(subscription.hasMissedEvents).toBe(true);
        await expect(readData(subscription)).resolves.toEqual([]);
    });

    it("drops a subscriber that falls behind, after what was waiting", async () => {
        const channel = createServerSentEventChannel({ maximumQueueSize: 2 });
        channel.publish({ data: "old", id: "0" });
        channel.publish({ data: "old", id: "1" });
        channel.publish({ data: "old", id: "2" });
        const slow = channel.subscribe({ lastEventId: "" });
        for (const data of ["a", "b", "c", "d"]) channel.publish({ data });

        const data: (string | undefined)[] = [];
        const read = async () => {
            for await (const event of slow) data.push(event.data);
        };
        await expect(read()).rejects.toThrow(
            "createServerSentEventChannel: a subscriber fell more than 2 events behind",
        );
        expect(data).toEqual(["old", "old", "old", "a", "b"]);
        await expect(slow.next()).resolves.toMatchObject({ done: true });
    });

    it("limits the queue once the replayed events are read", async () => {
        const channel = createServerSentEventChannel({ maximumQueueSize: 1 });
        channel.publish({ data: "old" });
        const slow = channel.subscribe({ lastEventId: "" });
        await slow.next();
        channel.publish({ data: "a" });
        channel.publish({ data: "b" });

        await expect(readData(slow)).rejects.toThrow("fell more than 1");
    });

    it("never drops a subscriber that keeps reading", async () => {
        const channel = createServerSentEventChannel({ maximumQueueSize: 1 });
        const subscription = channel.subscribe();
        for (let count = 0; count < 10; count += 1) {
            const next = subscription.next();
            channel.publish({ data: `${count}` });
            await expect(next).resolves.toMatchObject({ done: false });
        }
    });

    it("answers several waits in order", async () => {
        const channel = createServerSentEventChannel();
        const subscription = channel.subscribe();
        const waits = [subscription.next(), subscription.next()];
        channel.publish({ data: "a" });
        channel.publish({ data: "b" });
        const results = await Promise.all(waits);
        expect(results.map((result) => result.value?.data)).toEqual(["a", "b"]);
    });

    it.each(["return", "abort"])("ends at once on %s", async (way) => {
        const channel = createServerSentEventChannel();
        const controller = new AbortController();
        const subscription = channel.subscribe({ signal: controller.signal });
        const pending = subscription.next();
        if (way === "abort") controller.abort();
        else await subscription.return?.();
        channel.publish({ data: "late" });

        await expect(pending).resolves.toMatchObject({ done: true });
        await expect(subscription.next()).resolves.toMatchObject({
            done: true,
        });
    });

    it("drops the replay of a signal that had aborted", async () => {
        const signal = AbortSignal.abort();
        const open = createServerSentEventChannel();
        open.publish({ data: "a" });
        for (const channel of [open, closedChannel(2)]) {
            await expect(
                readData(channel.subscribe({ lastEventId: "", signal })),
            ).resolves.toEqual([]);
        }
    });

    it("refuses a bad event at publish, and any event after close", () => {
        const channel = createServerSentEventChannel();
        expect(() => channel.publish({ event: "a\nb" })).toThrow(RangeError);
        channel.close();
        expect(() => channel.publish({ data: "a" })).toThrow(
            "createServerSentEventChannel: the channel is closed",
        );
    });

    it.each([
        { historySize: -1 },
        { historySize: 1.5 },
        { historySize: Number.NaN },
        { maximumQueueSize: 0 },
    ])("refuses %j", (arguments_) => {
        expect(() => createServerSentEventChannel(arguments_)).toThrow(
            RangeError,
        );
    });

    it("gives a subscriber that fell behind the rest by default", async () => {
        const channel = createServerSentEventChannel();
        const slow = channel.subscribe();
        for (let id = 1; id <= 1500; id += 1) {
            channel.publish({ data: "x", id: `${id}` });
        }
        let lastEventId = "";
        const read = async () => {
            for await (const event of slow) lastEventId = event.id;
        };
        await expect(read()).rejects.toThrow("fell more than 1000");

        const rest = channel.subscribe({ lastEventId });
        channel.close();
        expect(rest.hasMissedEvents).toBe(false);
        await expect(readData(rest)).resolves.toHaveLength(500);
    });

    it.each([
        ["from the oldest kept one", 3, ["b", "c"]],
        ["from a dropped one over a kept one", 2, ["b", "c"]],
    ])("replays a repeated id %s", async (_name, historySize, expected) => {
        const channel = createServerSentEventChannel({ historySize });
        channel.publish({ data: "a", id: "u1" });
        channel.publish({ data: "b", id: "u2" });
        channel.publish({ data: "c", id: "u1" });
        const subscription = channel.subscribe({ lastEventId: "u1" });
        channel.close();

        expect(subscription.hasMissedEvents).toBe(false);
        await expect(readData(subscription)).resolves.toEqual(expected);
    });

    it.each([
        ["after close", 10, true],
        ["after it fell behind", 1, false],
    ])(
        "drops the waiting events on an abort %s",
        async (_name, maximumQueueSize, isClosed) => {
            const channel = createServerSentEventChannel({ maximumQueueSize });
            const controller = new AbortController();
            const subscription = channel.subscribe({
                signal: controller.signal,
            });
            channel.publish({ data: "a" });
            channel.publish({ data: "b" });
            if (isClosed) channel.close();
            controller.abort();

            await expect(subscription.next()).resolves.toMatchObject({
                done: true,
            });
        },
    );

    it("drops replayed events on an abort of a closed channel", async () => {
        const channel = createServerSentEventChannel();
        channel.publish({ data: "a" });
        channel.close();
        const controller = new AbortController();
        const subscription = channel.subscribe({
            lastEventId: "",
            signal: controller.signal,
        });
        controller.abort();

        await expect(subscription.next()).resolves.toMatchObject({
            done: true,
        });
    });

    it("stops listening once nothing is left to read", async () => {
        const channel = createServerSentEventChannel();
        const { signal } = new AbortController();
        const remove = vi.spyOn(signal, "removeEventListener");
        const subscription = channel.subscribe({ signal });
        channel.publish({ data: "a" });
        channel.close();
        expect(remove).not.toHaveBeenCalled();
        await subscription.next();

        expect(remove).toHaveBeenCalled();
    });

    it.each([
        ["a closed channel that kept nothing", 0],
        ["a return with events left", 3],
    ])("does not keep listening after %s", async (_name, count) => {
        const { signal } = new AbortController();
        const remove = vi.spyOn(signal, "removeEventListener");
        const subscription = closedChannel(count).subscribe({
            lastEventId: "",
            signal,
        });
        if (count > 0) {
            // Read in part, so that the queue has moved on.
            await subscription.next();
            await subscription.return?.();
        }

        expect(remove).toHaveBeenCalled();
    });
});
