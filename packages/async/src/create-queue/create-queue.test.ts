import { describe, expect, it, vi } from "vitest";
import { createQueue } from "./create-queue.js";
import { sleep } from "../sleep/sleep.js";

describe("createQueue", () => {
    it("runs one task at a time by default, in order", async () => {
        const queue = createQueue();
        const events: string[] = [];
        const add = (id: number): Promise<number> =>
            queue.add({
                run: async () => {
                    events.push(`start ${id}`);
                    await sleep(1);
                    events.push(`end ${id}`);
                    return id;
                },
            });

        await expect(Promise.all([add(1), add(2)])).resolves.toEqual([1, 2]);
        expect(events).toEqual(["start 1", "end 1", "start 2", "end 2"]);
    });

    it("runs up to concurrency tasks at once", async () => {
        const queue = createQueue({ concurrency: 2 });
        for (let id = 0; id < 5; id += 1) {
            void queue.add({ run: () => sleep(1) });
        }

        expect(queue.getActiveCount()).toBe(2);
        expect(queue.getSize()).toBe(3);
        await queue.onIdle();
        expect(queue.getActiveCount()).toBe(0);
        expect(queue.getSize()).toBe(0);
    });

    it("starts a higher priority first and keeps the order of equal ones", async () => {
        const queue = createQueue();
        const started: string[] = [];
        const add = (id: string, priority?: number): void => {
            void queue.add({
                run: () => started.push(id),
                ...(priority !== undefined && { priority }),
            });
        };
        queue.pause();
        add("a");
        add("low", -1);
        add("high", 5);
        add("b");
        add("high 2", 5);
        queue.resume();
        await queue.onIdle();

        expect(started).toEqual(["high", "high 2", "a", "b", "low"]);
    });

    it("starts nothing while paused", async () => {
        const queue = createQueue();
        const run = vi.fn();
        queue.pause();
        void queue.add({ run });
        await sleep(1);
        expect(run).not.toHaveBeenCalled();

        queue.resume();
        await queue.onIdle();
        expect(run).toHaveBeenCalledOnce();
    });

    it("rejects the waiting tasks on clear and finishes the running one", async () => {
        const queue = createQueue();
        const running = queue.add({ run: () => sleep(1).then(() => "ok") });
        const dropped = queue.add({ run: () => "never" });
        queue.clear();

        await expect(dropped).rejects.toMatchObject({ name: "AbortError" });
        await expect(running).resolves.toBe("ok");
    });

    it("drops an aborted task that waits, and goes on after a failure", async () => {
        const queue = createQueue();
        const controller = new AbortController();
        const failing = queue.add({
            run: () => Promise.reject(new Error("bad")),
        });
        const aborted = queue.add({
            run: () => "never",
            signal: controller.signal,
        });
        const last = queue.add({ run: () => "last" });
        controller.abort("left");

        await expect(aborted).rejects.toBe("left");
        await expect(failing).rejects.toThrow("bad");
        await expect(last).resolves.toBe("last");
        await expect(
            queue.add({ run: () => 1, signal: AbortSignal.abort("early") }),
        ).rejects.toBe("early");
    });

    it("starts no task that is aborted before its listener runs", async () => {
        const queue = createQueue();
        const controller = new AbortController();
        const run = vi.fn();
        // Registered first, so it runs while the aborted task still waits.
        controller.signal.addEventListener("abort", () => queue.resume());
        queue.pause();
        const aborted = queue.add({ run, signal: controller.signal });
        const ids = Array.from({ length: 20 }, (_item, id) => id);
        const others = ids.map((id) => queue.add({ run: () => id }));

        controller.abort("left");
        expect(queue.getSize()).toBe(19);

        await expect(aborted).rejects.toBe("left");
        await expect(Promise.all(others)).resolves.toEqual(ids);
        expect(run).not.toHaveBeenCalled();
        expect(queue.getSize()).toBe(0);
    });

    it("keeps order, size and clear right while a long line shrinks", async () => {
        const queue = createQueue();
        const started: number[] = [];
        queue.pause();
        const tasks = Array.from({ length: 10 }, (_item, id) =>
            queue.add({
                run: () => {
                    started.push(id);
                    if (id === 2) {
                        void queue.add({
                            run: () => started.push(99),
                            priority: 1,
                        });
                    }
                    if (id === 4) queue.clear();
                },
            }),
        );
        const results = Promise.allSettled(tasks);

        expect(queue.getSize()).toBe(10);
        queue.resume();
        await queue.onIdle();

        expect(started).toEqual([0, 1, 2, 99, 3, 4]);
        expect(queue.getSize()).toBe(0);
        const statuses = (await results).map(({ status }) => status);
        expect(statuses.filter((status) => status === "rejected")).toHaveLength(
            5,
        );
    });

    it("resolves onIdle at once for an empty queue, and after an abort empties it", async () => {
        const queue = createQueue();
        await queue.onIdle();

        queue.pause();
        const controller = new AbortController();
        const aborted = queue.add({ run: () => 1, signal: controller.signal });
        const idle = queue.onIdle();
        controller.abort("left");

        await expect(aborted).rejects.toBe("left");
        await expect(idle).resolves.toBeUndefined();
    });

    it.each([0, -1, 1.5, Number.NaN])(
        "throws for concurrency %s",
        (concurrency) => {
            expect(() => createQueue({ concurrency })).toThrow(
                new RangeError(
                    `createQueue: concurrency must be a positive integer or Infinity, received ${concurrency}`,
                ),
            );
        },
    );

    it("leaves no listener on a signal after clear", async () => {
        const queue = createQueue();
        const controller = new AbortController();
        const remove = vi.spyOn(controller.signal, "removeEventListener");
        queue.pause();
        const task = queue.add({ run: () => 1, signal: controller.signal });

        queue.clear();

        await expect(task).rejects.toMatchObject({ name: "AbortError" });
        expect(remove).toHaveBeenCalledTimes(1);
    });

    it("reports idle after the callers have the last result", async () => {
        const queue = createQueue();
        const seen: unknown[] = [];
        for (const value of [1, 2]) {
            void queue
                .add({ run: async () => value })
                .then((result) => seen.push(result));
        }
        void queue
            .add({ run: () => Promise.reject(new Error("no")) })
            .catch((error: unknown) => seen.push((error as Error).message));
        await queue.onIdle();
        expect(seen).toEqual([1, 2, "no"]);
    });

    it("drops many aborted tasks quickly and keeps the order", async () => {
        const queue = createQueue();
        const controller = new AbortController();
        const { signal } = controller;
        const order: number[] = [];
        const results = Array.from({ length: 20_000 }, (_, index) =>
            queue
                .add({
                    run: async () => order.push(index),
                    ...(index % 5000 === 1 ? {} : { signal }),
                })
                .catch(() => "gone"),
        );
        const started = performance.now();
        controller.abort();
        expect(performance.now() - started).toBeLessThan(1000);
        expect(queue.getSize()).toBe(4);
        await Promise.all(results);
        await queue.onIdle();
        expect(order.filter((index) => index % 5000 === 1)).toEqual([
            1, 5001, 10001, 15001,
        ]);
        expect(queue.getSize()).toBe(0);
    });

    it("frees the slot before a task settles, and a pause then holds the next", async () => {
        const queue = createQueue();
        const run = vi.fn();
        const first = queue.add({ run: () => "first" });
        const second = queue.add({ run });
        queue.pause();
        queue.resume();
        await first;
        queue.pause();
        await sleep(1);

        expect(run).not.toHaveBeenCalled();
        expect(queue.getActiveCount()).toBe(0);
        queue.resume();
        await second;
        expect(queue.getActiveCount()).toBe(0);
    });

    it("does not stop a task that has started", async () => {
        const queue = createQueue();
        const controller = new AbortController();
        const task = queue.add({
            run: () => sleep(1).then(() => "done"),
            signal: controller.signal,
        });
        controller.abort("late");

        await expect(task).resolves.toBe("done");
    });

    it("starts new tasks after clear dropped the rest of a line", async () => {
        const queue = createQueue();
        queue.pause();
        const first = queue.add({ run: () => "first" });
        const dropped = Promise.allSettled(
            [1, 2, 3, 4].map((id) => queue.add({ run: () => id })),
        );
        queue.resume();
        queue.clear();
        expect(queue.getSize()).toBe(0);
        const next = queue.add({ run: () => "next" });

        expect(queue.getSize()).toBe(1);
        await expect(Promise.all([first, next])).resolves.toEqual([
            "first",
            "next",
        ]);
        await dropped;
    });

    it("is not idle while a task waits in a paused queue, and is after clear", async () => {
        const queue = createQueue();
        const onIdle = vi.fn();
        queue.pause();
        const dropped = queue.add({ run: () => 1 }).catch(() => "dropped");
        const idle = queue.onIdle().then(onIdle);
        await sleep(1);
        expect(onIdle).not.toHaveBeenCalled();
        queue.clear();
        await idle;

        expect(onIdle).toHaveBeenCalledOnce();
        await expect(dropped).resolves.toBe("dropped");
    });

    it("counts an aborted task in the line once", async () => {
        const queue = createQueue();
        const controller = new AbortController();
        const sizes: number[] = [];
        queue.pause();
        const results = Promise.allSettled(
            Array.from({ length: 20 }, (_item, id) =>
                queue.add({
                    run: () => sizes.push(queue.getSize()),
                    ...(id === 1 && { signal: controller.signal }),
                }),
            ),
        );
        controller.abort();
        queue.resume();
        await results;

        expect(sizes).toEqual(Array.from({ length: 19 }, (_, id) => 18 - id));
    });
});
