import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLimiter } from "./create-limiter.js";

/** A task that takes `duration` ms and records when it started. */
function task(started: number[], id: number, duration = 100) {
    return {
        run: () => {
            started.push(id);
            return new Promise<number>((resolve) => {
                setTimeout(() => resolve(id), duration);
            });
        },
    };
}

describe("createLimiter", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("resolves every task with its result", async () => {
        const limiter = createLimiter({ concurrency: 2 });
        await expect(
            Promise.all(
                [1, 2, 3].map((id) => limiter({ run: async () => id })),
            ),
        ).resolves.toEqual([1, 2, 3]);
    });

    it("runs at most concurrency tasks, in order", async () => {
        const limiter = createLimiter({ concurrency: 2 });
        const started: number[] = [];
        const results = Promise.all(
            [1, 2, 3, 4].map((id) => limiter(task(started, id))),
        );

        await vi.advanceTimersByTimeAsync(0);
        expect(started).toEqual([1, 2]);
        await vi.advanceTimersByTimeAsync(100);
        expect(started).toEqual([1, 2, 3, 4]);
        await vi.advanceTimersByTimeAsync(100);
        await expect(results).resolves.toEqual([1, 2, 3, 4]);
    });

    it("starts at most limit tasks in an interval", async () => {
        const limiter = createLimiter({ limit: 2, interval: 500 });
        const started: number[] = [];
        for (const id of [1, 2, 3, 4, 5]) void limiter(task(started, id, 1));

        await vi.advanceTimersByTimeAsync(499);
        expect(started).toEqual([1, 2]);
        await vi.advanceTimersByTimeAsync(1);
        expect(started).toEqual([1, 2, 3, 4]);
        await vi.advanceTimersByTimeAsync(501);
        expect(started).toEqual([1, 2, 3, 4, 5]);
    });

    it("counts the interval from the start of a task, not from when it was queued", async () => {
        const limiter = createLimiter({ limit: 1, interval: 100 });
        const started: number[] = [];
        void limiter(task(started, 1, 1));
        void limiter(task(started, 2, 1));
        // The caller keeps working for 60 ms, so the first task starts late.
        vi.advanceTimersByTime(60);

        await vi.advanceTimersByTimeAsync(99);
        expect(started).toEqual([1]);
        await vi.advanceTimersByTimeAsync(1);
        expect(started).toEqual([1, 2]);
    });

    it.each([
        [
            { concurrency: 0 },
            "concurrency must be a positive integer or Infinity, received 0",
        ],
        [
            { limit: Number.NaN },
            "limit must be a positive integer or Infinity, received NaN",
        ],
        [{ interval: 0 }, "interval must be above 0, received 0"],
        [{ interval: Number.NaN }, "interval must be above 0, received NaN"],
    ])("throws for %o", (options, message) => {
        expect(() => createLimiter(options)).toThrow(
            new RangeError(`createLimiter: ${message}`),
        );
    });

    it("keeps to an interval longer than a timer takes", async () => {
        const day = 86_400_000;
        const limiter = createLimiter({ limit: 1, interval: 30 * day });
        const started: number[] = [];
        void limiter(task(started, 1));
        void limiter(task(started, 2));

        await vi.advanceTimersByTimeAsync(29 * day);
        expect(started).toEqual([1]);
        await vi.advanceTimersByTimeAsync(day + 1);
        expect(started).toEqual([1, 2]);
    });

    it("starts no task of a signal that aborts, though a place comes free", async () => {
        const limiter = createLimiter({ limit: 1, interval: 20 });
        const controller = new AbortController();
        const started: number[] = [];
        void limiter(task(started, 1));
        const dropped = [2, 3].map((id) =>
            limiter({ ...task(started, id), signal: controller.signal }),
        );
        const results = Promise.allSettled(dropped);

        // The clock moves, but the timer has not fired yet.
        vi.setSystemTime(Date.now() + 40);
        vi.spyOn(performance, "now").mockReturnValue(performance.now() + 40);
        controller.abort("stopped");

        expect(await results).toEqual([
            { status: "rejected", reason: "stopped" },
            { status: "rejected", reason: "stopped" },
        ]);
        expect(started).toEqual([1]);
        vi.restoreAllMocks();
    });

    it("works through a long line fast", async () => {
        vi.useRealTimers();
        const limiter = createLimiter({ concurrency: 1 });
        const started = performance.now();

        await Promise.all(
            Array.from({ length: 200_000 }, () =>
                limiter({ run: async () => 1 }),
            ),
        );

        expect(performance.now() - started).toBeLessThan(3000);
    }, 30_000);

    it("has no limit by default", async () => {
        const limiter = createLimiter();
        const started: number[] = [];
        for (const id of [1, 2, 3]) void limiter(task(started, id));

        await vi.advanceTimersByTimeAsync(0);

        expect(started).toEqual([1, 2, 3]);
    });

    it("keeps going after a failed task", async () => {
        const limiter = createLimiter({ concurrency: 1 });
        const failed = limiter({
            run: () => {
                throw new Error("down");
            },
        });
        const next = limiter({ run: async () => "next" });

        await expect(failed).rejects.toThrow("down");
        await expect(next).resolves.toBe("next");
    });

    it("counts the cost of a task that fails", async () => {
        const limiter = createLimiter({ limit: 1, interval: 200 });
        const started: number[] = [];
        const failed = limiter({
            run: () => {
                throw new Error("down");
            },
        });
        void failed.catch(() => undefined);
        void limiter(task(started, 2));

        await vi.advanceTimersByTimeAsync(199);
        expect(started).toEqual([]);
        await vi.advanceTimersByTimeAsync(2);
        expect(started).toEqual([2]);
        await expect(failed).rejects.toThrow("down");
    });

    it("drops a waiting task on abort and clears the timer", async () => {
        const limiter = createLimiter({ limit: 1 });
        const controller = new AbortController();
        const run = vi.fn(async () => "waited");
        await limiter({ run: async () => "first" });
        const dropped = limiter({ run, signal: controller.signal });
        controller.abort("stop");

        await expect(dropped).rejects.toBe("stop");
        expect(vi.getTimerCount()).toBe(0);
        expect(run).not.toHaveBeenCalled();
    });

    it("listens to a shared signal once, however many tasks wait", async () => {
        const { signal } = new AbortController();
        const add = vi.spyOn(signal, "addEventListener");
        const limiter = createLimiter({ concurrency: 1 });
        void limiter({ run: async () => 0 });
        const results = Promise.all(
            [1, 2, 3].map((id) => limiter({ run: async () => id, signal })),
        );

        await expect(results).resolves.toEqual([1, 2, 3]);
        expect(add).toHaveBeenCalledTimes(1);
    });

    it("rejects a task with an aborted signal", async () => {
        const limiter = createLimiter();
        await expect(
            limiter({
                run: async () => "done",
                signal: AbortSignal.abort("stop"),
            }),
        ).rejects.toBe("stop");
    });

    it("counts what tasks cost against the limit, in order", async () => {
        const limiter = createLimiter({ limit: 10, interval: 100 });
        const started: number[] = [];
        for (const [id, cost] of [
            [1, 4],
            [2, 5],
            [3, 6],
            [4, 1],
        ] as const) {
            void limiter({ ...task(started, id, 1), cost });
        }

        // 3 does not fit, and holds 4 back though 4 would fit.
        await vi.advanceTimersByTimeAsync(99);
        expect(started).toEqual([1, 2]);
        await vi.advanceTimersByTimeAsync(2);
        expect(started).toEqual([1, 2, 3, 4]);
    });

    it("waits until enough of the limit is free", async () => {
        const limiter = createLimiter({ limit: 10, interval: 100 });
        const started: number[] = [];
        void limiter({ ...task(started, 1), cost: 2 });
        await vi.advanceTimersByTimeAsync(50);
        void limiter({ ...task(started, 2), cost: 8 });
        void limiter({ ...task(started, 3), cost: 5 });

        await vi.advanceTimersByTimeAsync(99);
        expect(started).toEqual([1, 2]);
        await vi.advanceTimersByTimeAsync(2);
        expect(started).toEqual([1, 2, 3]);
    });

    it("refuses a cost above the limit without holding up the line", async () => {
        const limiter = createLimiter({ limit: 10 });
        const run = vi.fn(async () => "never");

        await expect(limiter({ run, cost: 11 })).rejects.toThrow(
            new RangeError(
                "createLimiter: cost must be at most the limit of 10, received 11",
            ),
        );
        expect(run).not.toHaveBeenCalled();
        await expect(limiter({ run: async () => "next" })).resolves.toBe(
            "next",
        );
    });

    it("takes a cost that rounds to just above the limit", async () => {
        let cost = 0;
        for (let index = 0; index < 30; index += 1) cost += 0.1;
        const limiter = createLimiter({ limit: 3 });

        await expect(limiter({ cost, run: async () => "ran" })).resolves.toBe(
            "ran",
        );
    });

    it("counts a cost of 0, a negative one and NaN as nothing", async () => {
        const limiter = createLimiter({ limit: 1 });
        const started: number[] = [];
        for (const [id, cost] of [0, 1, -5, Number.NaN, 0].entries()) {
            void limiter({ ...task(started, id), cost });
        }

        await vi.advanceTimersByTimeAsync(0);
        expect(started).toEqual([0, 1, 2, 3, 4]);
    });

    it("fits fractions that add up to the limit", async () => {
        const limiter = createLimiter({ limit: 1 });
        const started: number[] = [];
        for (let id = 0; id < 20; id += 1) {
            void limiter({ ...task(started, id), cost: 0.05 });
        }

        await vi.advanceTimersByTimeAsync(0);
        expect(started).toHaveLength(20);
    });

    it("lets no whole unit past a large limit", async () => {
        const limiter = createLimiter({ limit: 1e9, interval: 50 });
        const started: number[] = [];
        const first = limiter({ cost: 1e9, run: async () => started.push(1) });
        const second = limiter({ run: async () => started.push(2) });
        await first;

        expect(started).toEqual([1]);
        await vi.runAllTimersAsync();
        await second;
        expect(started).toEqual([1, 2]);
    });

    it("does not stop a task that has started", async () => {
        const limiter = createLimiter();
        const controller = new AbortController();
        const started: number[] = [];
        const result = limiter({
            ...task(started, 1),
            signal: controller.signal,
        });
        await vi.advanceTimersByTimeAsync(0);
        expect(started).toEqual([1]);
        controller.abort("late");
        await vi.advanceTimersByTimeAsync(100);

        await expect(result).resolves.toBe(1);
    });

    it("never calls a task that is aborted by the code that queued it", async () => {
        const limiter = createLimiter({ concurrency: 1 });
        const controller = new AbortController();
        const started: number[] = [];
        const dropped = limiter({
            ...task(started, 1),
            signal: controller.signal,
        });
        const next = limiter(task(started, 2));
        controller.abort("early");

        await expect(dropped).rejects.toBe("early");
        await vi.advanceTimersByTimeAsync(100);
        await expect(next).resolves.toBe(2);
        expect(started).toEqual([2]);
    });

    it("keeps to the limit when the caller works for longer than an interval", async () => {
        const limiter = createLimiter({ limit: 1, interval: 100 });
        const started: number[] = [];
        void limiter(task(started, 1, 1));
        vi.advanceTimersByTime(250);
        void limiter(task(started, 2, 1));

        await vi.advanceTimersByTimeAsync(99);
        expect(started).toEqual([1]);
        await vi.advanceTimersByTimeAsync(1);
        expect(started).toEqual([1, 2]);
    });

    it("starts the next task at once when the one that held it back is aborted", async () => {
        const limiter = createLimiter({ limit: 10, interval: 100 });
        const controller = new AbortController();
        const started: number[] = [];
        void limiter({ ...task(started, 1, 1), cost: 8 });
        const large = limiter({
            ...task(started, 2, 1),
            cost: 5,
            signal: controller.signal,
        });
        void limiter({ ...task(started, 3, 1), cost: 2 });
        await vi.advanceTimersByTimeAsync(10);
        expect(started).toEqual([1]);
        controller.abort("stop");
        await expect(large).rejects.toBe("stop");
        await vi.advanceTimersByTimeAsync(1);

        expect(started).toEqual([1, 3]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("leaves no listener on a signal once the task has started", async () => {
        const { signal } = new AbortController();
        const remove = vi.spyOn(signal, "removeEventListener");
        await createLimiter()({ run: async () => 1, signal });

        expect(remove).toHaveBeenCalledOnce();
    });
});
