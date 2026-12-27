import { describe, expect, it, vi } from "vitest";
import { createEventEmitter } from "../create-event-emitter/create-event-emitter.js";
import { iterateEvents } from "./iterate-events.js";

/** Reads `count` values from a stream. */
async function read(
    iterator: AsyncIterableIterator<unknown>,
    count: number,
): Promise<unknown[]> {
    const values: unknown[] = [];
    for (let index = 0; index < count; index += 1) {
        values.push((await iterator.next()).value);
    }

    return values;
}

describe("iterateEvents", () => {
    it("yields the events sent before and after the loop starts", async () => {
        const emitter = createEventEmitter<{ tick: number }>();
        const ticks = iterateEvents({ source: emitter, name: "tick" });
        emitter.emit("tick", 1);
        const values: number[] = [];

        const loop = (async () => {
            for await (const tick of ticks) {
                values.push(tick);
                if (values.length === 3) break;
            }
        })();
        emitter.emit("tick", 2);
        emitter.emit("tick", 3);
        await loop;

        expect(values).toEqual([1, 2, 3]);
        expect(emitter.listenerCount()).toBe(0);
        await expect(ticks.next()).resolves.toMatchObject({ done: true });
    });

    it("yields the events of an EventTarget until the signal aborts", async () => {
        const target = new EventTarget();
        const remove = vi.spyOn(target, "removeEventListener");
        const controller = new AbortController();
        const messages = iterateEvents({
            source: target,
            name: "message",
            signal: controller.signal,
        });
        const event = new Event("message");
        target.dispatchEvent(event);
        await expect(messages.next()).resolves.toEqual({
            done: false,
            value: event,
        });

        const waiting = [messages.next(), messages.next()];
        controller.abort();

        for (const result of await Promise.all(waiting)) {
            expect(result.done).toBe(true);
        }
        expect(remove).toHaveBeenCalledTimes(1);
    });

    it("drops the waiting events on an abort", async () => {
        const emitter = createEventEmitter<{ tick: number }>();
        const controller = new AbortController();
        const ticks = iterateEvents({
            source: emitter,
            name: "tick",
            signal: controller.signal,
        });
        emitter.emit("tick", 1);
        controller.abort();

        await expect(ticks.next()).resolves.toMatchObject({ done: true });
    });

    it("stays waiting after clear of the emitter, until the signal aborts", async () => {
        const emitter = createEventEmitter<{ tick: number }>();
        const controller = new AbortController();
        const ticks = iterateEvents({
            source: emitter,
            name: "tick",
            signal: controller.signal,
        });
        const onRead = vi.fn();
        const next = ticks.next().then(onRead);

        emitter.clear();
        emitter.emit("tick", 1);
        await new Promise((resolve) => setTimeout(resolve));
        expect(onRead).not.toHaveBeenCalled();

        controller.abort();
        await next;
        expect(onRead).toHaveBeenCalledWith({ done: true, value: undefined });
    });

    it("does not listen when the signal has already aborted", async () => {
        const emitter = createEventEmitter<{ tick: number }>();
        const ticks = iterateEvents({
            source: emitter,
            name: "tick",
            signal: AbortSignal.abort(),
        });

        expect(emitter.listenerCount()).toBe(0);
        await expect(ticks.next()).resolves.toMatchObject({ done: true });
    });

    it.each([
        ["oldest", [3, 4]],
        ["newest", [1, 2]],
    ] as const)("drops the %s event of a full buffer", async (drop, kept) => {
        const emitter = createEventEmitter<{ tick: number }>();
        const ticks = iterateEvents({
            source: emitter,
            name: "tick",
            maximumBuffered: 2,
            drop,
        });
        for (const tick of [1, 2, 3, 4]) emitter.emit("tick", tick);

        await expect(read(ticks, 2)).resolves.toEqual(kept);
        await ticks.return?.();
    });

    it("keeps 1000 events by default, and all with Infinity", async () => {
        const emitter = createEventEmitter<{ tick: number }>();
        const some = iterateEvents({ source: emitter, name: "tick" });
        const all = iterateEvents({
            source: emitter,
            name: "tick",
            maximumBuffered: Infinity,
        });
        for (let tick = 0; tick < 100_000; tick += 1) {
            emitter.emit("tick", tick);
        }

        await expect(read(some, 1)).resolves.toEqual([99_000]);
        const values = await read(all, 100_000);
        expect(values[99_999]).toBe(99_999);
    });

    it.each([0, -1, 1.5, Number.NaN])("refuses a buffer of %s", (size) => {
        expect(() =>
            iterateEvents({
                source: new EventTarget(),
                name: "x",
                maximumBuffered: size,
            }),
        ).toThrow(
            new RangeError(
                `iterateEvents: maximumBuffered must be a positive integer or Infinity, received ${size}`,
            ),
        );
    });

    it.each(["abort", "return"])(
        "drops the event being sent when an earlier listener calls %s",
        async (way) => {
            const emitter = createEventEmitter<{ tick: number }>();
            const controller = new AbortController();
            emitter.on("tick", () => {
                if (way === "abort") controller.abort();
                else void ticks.return?.();
            });
            const ticks = iterateEvents({
                source: emitter,
                name: "tick",
                signal: controller.signal,
            });

            emitter.emit("tick", 1);

            await expect(ticks.next()).resolves.toMatchObject({ done: true });
        },
    );

    it("gives an event to a reader that already waits", async () => {
        const target = new EventTarget();
        const messages = iterateEvents({ source: target, name: "message" });
        const reads = [messages.next(), messages.next()];
        const event = new Event("message");
        target.dispatchEvent(event);
        target.dispatchEvent(event);
        await expect(Promise.all(reads)).resolves.toEqual([
            { done: false, value: event },
            { done: false, value: event },
        ]);
    });
});
