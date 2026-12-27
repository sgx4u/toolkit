import { describe, expect, it, vi } from "vitest";
import { createEventEmitter } from "./create-event-emitter.js";

type Events = {
    saved: { id: number };
    closed: undefined;
};

describe("createEventEmitter", () => {
    it("sends a payload to the listeners in the order they were added", () => {
        const emitter = createEventEmitter<Events>();
        const calls: string[] = [];
        emitter.on("saved", ({ id }) => calls.push(`first ${id}`));
        emitter.onAny((event) => calls.push(`any ${event.name}`));
        emitter.on("saved", ({ id }) => calls.push(`second ${id}`));

        emitter.emit("saved", { id: 7 });
        emitter.emit("closed");

        expect(calls).toEqual([
            "first 7",
            "any saved",
            "second 7",
            "any closed",
        ]);
    });

    it("removes a listener with the returned function and with off", () => {
        const { on, off, emit, onAny, listenerCount } =
            createEventEmitter<Events>();
        const listener = vi.fn();
        const stop = on("closed", listener);
        on("saved", listener);
        on("saved", listener);
        const stopAny = onAny(listener);
        expect(listenerCount()).toBe(4);
        expect(listenerCount("saved")).toBe(2);
        expect(listenerCount("closed")).toBe(1);

        stop();
        stop();
        off("saved", listener);
        off("closed", listener);
        stopAny();
        emit("saved", { id: 1 });
        emit("closed");

        expect(listener).not.toHaveBeenCalled();
        expect(listenerCount()).toBe(0);
    });

    it("runs a function added twice two times, and off removes both", () => {
        const emitter = createEventEmitter<Events>();
        const listener = vi.fn();
        emitter.on("closed", listener);
        emitter.on("closed", listener);
        emitter.emit("closed");
        expect(listener).toHaveBeenCalledTimes(2);

        emitter.off("closed", listener);

        expect(emitter.listenerCount("closed")).toBe(0);
    });

    it("does not disturb an emit when the listeners change during it", () => {
        const emitter = createEventEmitter<Events>();
        const calls: string[] = [];
        let stopSecond = (): void => undefined;
        emitter.once("closed", () => {
            calls.push("first");
            stopSecond();
            emitter.on("closed", () => calls.push("added"));
        });
        stopSecond = emitter.on("closed", () => calls.push("second"));

        emitter.emit("closed");
        expect(calls).toEqual(["first", "second"]);

        emitter.emit("closed");
        expect(calls).toEqual(["first", "second", "added"]);
    });

    it("runs a once listener one time, also when the emit is re-entered", () => {
        const emitter = createEventEmitter<Events>();
        const listener = vi.fn();
        let isAgain = false;
        emitter.on("closed", () => {
            if (isAgain) return;
            isAgain = true;
            emitter.emit("closed");
        });
        emitter.once("closed", listener);

        emitter.emit("closed");

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it("runs every listener and throws the error afterwards", () => {
        const emitter = createEventEmitter<Events>();
        const last = vi.fn();
        const error = new Error("bad");
        emitter.on("closed", () => {
            throw error;
        });
        emitter.on("closed", last);

        expect(() => emitter.emit("closed")).toThrow(error);
        expect(last).toHaveBeenCalledTimes(1);

        emitter.on("closed", () => {
            throw new Error("worse");
        });
        expect(() => emitter.emit("closed")).toThrow(AggregateError);
    });

    it("gives errors and rejections to onError", async () => {
        const onError = vi.fn();
        const emitter = createEventEmitter<Events>({ onError });
        emitter.on("saved", () => {
            throw "thrown";
        });
        emitter.on("saved", async () => {
            throw "rejected";
        });

        emitter.emit("saved", { id: 1 });
        await Promise.resolve();

        const context = { name: "saved", payload: { id: 1 } };
        expect(onError.mock.calls).toEqual([
            ["thrown", context],
            ["rejected", context],
        ]);
    });

    it("throws what onError itself throws", () => {
        const emitter = createEventEmitter<Events>({
            onError: () => {
                throw new Error("handler");
            },
        });
        emitter.on("closed", () => {
            throw new Error("listener");
        });

        expect(() => emitter.emit("closed")).toThrow("handler");
    });

    it("waits for async listeners together or in series", async () => {
        const emitter = createEventEmitter<Events>();
        const calls: string[] = [];
        for (const name of ["a", "b"]) {
            emitter.on("closed", async () => {
                calls.push(`start ${name}`);
                await Promise.resolve();
                calls.push(`end ${name}`);
            });
        }

        await emitter.emitAsync("closed");
        expect(calls).toEqual(["start a", "start b", "end a", "end b"]);

        calls.length = 0;
        await emitter.emitAsync("closed", undefined, { isSeries: true });
        expect(calls).toEqual(["start a", "end a", "start b", "end b"]);
    });

    it.each([false, true])(
        "rejects after every listener finished, in series: %s",
        async (isSeries) => {
            const emitter = createEventEmitter<Events>();
            const last = vi.fn();
            emitter.on("closed", () => {
                throw new Error("first");
            });
            emitter.on("closed", async () => last());

            await expect(
                emitter.emitAsync("closed", undefined, { isSeries }),
            ).rejects.toThrow("first");
            expect(last).toHaveBeenCalledTimes(1);
        },
    );

    it("resolves emitAsync when onError takes the error", async () => {
        const onError = vi.fn();
        const emitter = createEventEmitter<Events>({ onError });
        emitter.on("closed", () => Promise.reject(new Error("no")));

        await emitter.emitAsync("closed");

        expect(onError).toHaveBeenCalledTimes(1);
    });

    it("waits for the next event", async () => {
        const emitter = createEventEmitter<Events>();
        const controller = new AbortController();
        const saved = emitter.waitFor("saved", {
            signal: controller.signal,
        });

        emitter.emit("saved", { id: 2 });

        await expect(saved).resolves.toEqual({ id: 2 });
        expect(emitter.listenerCount()).toBe(0);
    });

    it("gives a wait the event whose earlier listener calls clear", async () => {
        const emitter = createEventEmitter<{ close: number }>();
        emitter.once("close", () => emitter.clear());
        const wait = emitter.waitFor("close");
        emitter.emit("close", 7);
        await expect(wait).resolves.toBe(7);
    });

    it("ends a wait on an abort or a clear and leaves no listener", async () => {
        const emitter = createEventEmitter<Events>();
        const controller = new AbortController();
        const { signal } = controller;
        const aborted = emitter.waitFor("saved", { signal });
        controller.abort(new Error("stop"));
        await expect(aborted).rejects.toThrow("stop");
        await expect(emitter.waitFor("saved", { signal })).rejects.toThrow(
            "stop",
        );
        expect(emitter.listenerCount()).toBe(0);

        const cleared = emitter.waitFor("saved", {
            signal: new AbortController().signal,
            filter: () => false,
        });
        const other = emitter.waitFor("closed");
        emitter.clear("saved");
        await expect(cleared).rejects.toMatchObject({ name: "AbortError" });
        expect(emitter.listenerCount()).toBe(1);
        emitter.onAny(() => undefined);
        emitter.clear();
        await expect(other).rejects.toMatchObject({ name: "AbortError" });
        expect(emitter.listenerCount()).toBe(0);
    });

    it("keeps the event of a wait that aborts while emitAsync runs", async () => {
        const emitter = createEventEmitter<Events>();
        const controller = new AbortController();
        emitter.on("saved", async () => {
            await Promise.resolve();
            controller.abort();
        });
        const next = emitter.waitFor("saved", { signal: controller.signal });
        await emitter.emitAsync("saved", { id: 1 }, { isSeries: true });
        await expect(next).resolves.toEqual({ id: 1 });
    });

    it("waits for the first payload that passes the filter", async () => {
        const emitter = createEventEmitter<Events>();
        const filter = vi.fn(({ id }: { id: number }) => id > 1);
        const saved = emitter.waitFor("saved", { filter });

        emitter.emit("saved", { id: 1 });
        expect(emitter.listenerCount("saved")).toBe(1);
        emitter.emit("saved", { id: 2 });
        emitter.emit("saved", { id: 3 });

        await expect(saved).resolves.toEqual({ id: 2 });
        expect(filter).toHaveBeenCalledTimes(2);
        expect(emitter.listenerCount()).toBe(0);
    });

    it("goes on waiting when the filter finds no answer", async () => {
        const emitter = createEventEmitter<Events>();
        // What a lookup gives without `noUncheckedIndexedAccess`.
        const wanted = { 2: true } as Record<number, boolean>;
        const saved = emitter.waitFor("saved", {
            filter: ({ id }) => wanted[id]!,
        });

        emitter.emit("saved", { id: 1 });
        emitter.emit("saved", { id: 2 });

        await expect(saved).resolves.toEqual({ id: 2 });
    });

    it("ends a filtered wait on an abort", async () => {
        const emitter = createEventEmitter<Events>();
        const controller = new AbortController();
        const saved = emitter.waitFor("saved", {
            filter: () => false,
            signal: controller.signal,
        });
        emitter.emit("saved", { id: 1 });

        controller.abort(new Error("stop"));

        await expect(saved).rejects.toThrow("stop");
        expect(emitter.listenerCount()).toBe(0);
    });

    it.each([false, true])(
        "rejects the wait, not the emit, when the filter throws (onError: %s)",
        async (hasOnError) => {
            const onError = vi.fn();
            const emitter = createEventEmitter<Events>(
                hasOnError ? { onError } : {},
            );
            const last = vi.fn();
            const saved = emitter.waitFor("saved", {
                filter: () => {
                    throw new Error("bad filter");
                },
            });
            emitter.on("saved", last);

            emitter.emit("saved", { id: 1 });
            await expect(saved).rejects.toThrow("bad filter");
            await emitter.emitAsync("saved", { id: 2 });

            expect(last).toHaveBeenCalledTimes(2);
            expect(onError).not.toHaveBeenCalled();
            expect(emitter.listenerCount()).toBe(1);
        },
    );

    it("keeps the first match while emitAsync runs in series", async () => {
        const emitter = createEventEmitter<{ x: number }>();
        emitter.on("x", async (value) => {
            if (value === 2) emitter.emit("x", 3);
        });
        const next = emitter.waitFor("x", { filter: (value) => value > 1 });

        await emitter.emitAsync("x", 1, { isSeries: true });
        await emitter.emitAsync("x", 2, { isSeries: true });

        await expect(next).resolves.toBe(2);
    });

    it("takes any event name, and many listeners", () => {
        const emitter = createEventEmitter<Record<string, number>>();
        let total = 0;
        for (let index = 0; index < 20_000; index += 1) {
            emitter.on("__proto__", (value) => (total += value));
        }

        emitter.emit("__proto__", 1);
        emitter.emit("toString", 1);

        expect(total).toBe(20_000);
    });

    it.each([true, false])(
        "gives once and waitFor the event they were waiting for (series: %s)",
        async (isSeries) => {
            const emitter = createEventEmitter<{ x: number }>();
            let release = (): void => undefined;
            const gate = new Promise<void>((resolve) => {
                release = resolve;
            });
            emitter.on("x", (value) => {
                if (value !== 1) return undefined;
                if (!isSeries) emitter.emit("x", 2);

                return gate;
            });
            const listener = vi.fn();
            emitter.once("x", listener);
            const next = emitter.waitFor("x");

            const done = emitter.emitAsync("x", 1, { isSeries });
            if (isSeries) emitter.emit("x", 2);
            release();
            await done;

            await expect(next).resolves.toBe(1);
            expect(listener.mock.calls).toEqual([[1]]);
        },
    );
});
