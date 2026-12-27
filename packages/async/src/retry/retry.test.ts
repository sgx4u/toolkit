import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSemaphore } from "../create-semaphore/create-semaphore.js";
import { sleep } from "../sleep/sleep.js";
import { withTimeout } from "../with-timeout/with-timeout.js";
import { retry } from "./retry.js";

/** A `run` that fails until the given attempt. */
function failUntil(success: number) {
    return vi.fn(async ({ attempt }: { attempt: number }) => {
        if (attempt < success) throw new Error(`failed ${attempt}`);
        return "done";
    });
}

describe("retry", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("resolves with the first value", async () => {
        await expect(
            retry({ run: async ({ attempt }) => attempt }),
        ).resolves.toBe(1);
    });

    it("retries with a growing delay until it works", async () => {
        const onRetry = vi.fn();
        const run = failUntil(3);
        const result = retry({ run, onRetry, baseDelay: 10, jitter: "none" });

        await vi.runAllTimersAsync();

        await expect(result).resolves.toBe("done");
        expect(onRetry.mock.calls.map(([event]) => event.delay)).toEqual([
            10, 20,
        ]);
    });

    it.each([
        [undefined, 3],
        [5, 5],
        [1, 1],
        [1500, 1500],
    ])(
        "with maximumAttempts %s calls run %d times and keeps its error",
        async (maximumAttempts, calls) => {
            const error = new Error("down");
            const run = vi.fn(() => Promise.reject(error));
            const result = retry({
                run,
                baseDelay: 0,
                ...(maximumAttempts === undefined ? {} : { maximumAttempts }),
            });

            const rejected = expect(result).rejects.toBe(error);
            await vi.runAllTimersAsync();

            await rejected;
            expect(run).toHaveBeenCalledTimes(calls);
        },
    );

    it("goes on without an end for Infinity, until the signal aborts", async () => {
        const controller = new AbortController();
        const run = vi.fn(async () => {
            throw new Error("down");
        });
        const result = retry({
            run,
            maximumAttempts: Number.POSITIVE_INFINITY,
            baseDelay: 0,
            signal: controller.signal,
        });
        const rejected = expect(result).rejects.toBe("stop");

        await vi.advanceTimersByTimeAsync(3000);
        expect(run.mock.calls.length).toBeGreaterThan(1000);
        controller.abort("stop");

        await rejected;
        expect(vi.getTimerCount()).toBe(0);
    });

    it("lets a timer run between attempts without a delay", async () => {
        vi.useRealTimers();
        const signal = AbortSignal.timeout(20);

        await expect(
            retry({
                run: () => Promise.reject(new Error("down")),
                maximumAttempts: Number.POSITIVE_INFINITY,
                baseDelay: 0,
                signal,
            }),
        ).rejects.toMatchObject({ name: "TimeoutError" });
    });

    it("gives run a signal that the other functions take as it is", async () => {
        const lock = createSemaphore({ permits: 1 });
        const result = retry({
            run: async ({ signal }) => {
                await sleep({ duration: 0, signal });
                return withTimeout({
                    run: () => lock.runExclusive({ run: () => "done", signal }),
                    timeout: 1000,
                    signal,
                });
            },
        });
        await vi.runAllTimersAsync();

        await expect(result).resolves.toBe("done");
    });

    it.each([0, -1, 1.5, Number.NaN])(
        "throws for maximumAttempts %s",
        async (maximumAttempts) => {
            await expect(
                retry({ run: async () => 1, maximumAttempts }),
            ).rejects.toThrow(
                new RangeError(
                    `retry: maximumAttempts must be a positive integer or Infinity, received ${maximumAttempts}`,
                ),
            );
        },
    );

    it.each([
        ["pending", () => new Promise<boolean>(() => undefined)],
        ["false", async () => false],
    ])(
        "rejects with the reason when the signal aborts while shouldRetry is %s",
        async (_name, answer) => {
            const controller = new AbortController();
            const result = retry({
                run: failUntil(9),
                shouldRetry: () => {
                    controller.abort("stopped");
                    return answer();
                },
                signal: controller.signal,
            });

            await expect(result).rejects.toBe("stopped");
        },
    );

    it("ignores a rejection of an async onRetry", async () => {
        vi.useRealTimers();
        let calls = 0;

        // Vitest fails the run on a rejection that nothing handles. A mock
        // function would handle it, so `onRetry` is a plain one.
        await expect(
            retry({
                run: async ({ attempt }) => {
                    if (attempt < 2) throw new Error("busy");
                    return "done";
                },
                baseDelay: 0,
                onRetry: async () => {
                    calls += 1;
                    throw new Error("log down");
                },
            }),
        ).resolves.toBe("done");
        expect(calls).toBe(1);
    });

    it("rejects with what onRetry throws, and does not try again", async () => {
        const run = vi.fn(() => Promise.reject(new Error("busy")));

        await expect(
            retry({
                run,
                onRetry: () => {
                    throw new Error("stop");
                },
            }),
        ).rejects.toThrow("stop");
        expect(run).toHaveBeenCalledOnce();
    });

    it("stops when shouldRetry says no", async () => {
        const run = failUntil(9);
        const shouldRetry = vi.fn(async () => false);

        await expect(retry({ run, shouldRetry })).rejects.toThrow("failed 1");
        expect(shouldRetry).toHaveBeenCalledWith(expect.any(Error), 1);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("lets getDelay replace the backoff delay", async () => {
        const onRetry = vi.fn();
        const getDelay = vi.fn((_error: unknown, attempt: number) =>
            attempt === 1 ? 60_000 : undefined,
        );
        const result = retry({
            run: failUntil(3),
            getDelay,
            onRetry,
            jitter: "none",
        });

        await vi.runAllTimersAsync();

        await expect(result).resolves.toBe("done");
        expect(onRetry.mock.calls.map(([event]) => event.delay)).toEqual([
            60_000, 1000,
        ]);
    });

    it("rejects with the abort reason during a wait and clears it", async () => {
        const controller = new AbortController();
        const run = failUntil(9);
        const result = retry({ run, signal: controller.signal });
        const rejected = expect(result).rejects.toBe("stop");

        await vi.advanceTimersByTimeAsync(0);
        controller.abort("stop");

        await rejected;
        expect(vi.getTimerCount()).toBe(0);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("rejects with the abort reason while run is working", async () => {
        const controller = new AbortController();
        const result = retry({
            run: () => new Promise<never>(() => undefined),
            signal: controller.signal,
        });
        controller.abort("stop");

        await expect(result).rejects.toBe("stop");
    });

    it("does not call run for an aborted signal", async () => {
        const run = failUntil(1);
        const result = retry({ run, signal: AbortSignal.abort("stop") });

        await expect(result).rejects.toBe("stop");
        expect(run).not.toHaveBeenCalled();
    });

    it("tries again when shouldRetry says yes", async () => {
        const result = retry({ run: failUntil(2), shouldRetry: () => true });
        await vi.runAllTimersAsync();

        await expect(result).resolves.toBe("done");
    });

    it("rejects with the abort reason when the last run fails because of it", async () => {
        const controller = new AbortController();
        const result = retry({
            run: () => {
                controller.abort("stop");
                throw new Error("connection closed");
            },
            maximumAttempts: 1,
            signal: controller.signal,
        });

        await expect(result).rejects.toBe("stop");
    });
});
