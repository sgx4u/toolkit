import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { poll } from "./poll.js";

describe("poll", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("runs at once and again after each interval until it should stop", async () => {
        const attempts: number[] = [];
        const result = poll({
            run: async ({ attempt }) => {
                attempts.push(attempt);
                return { status: attempt === 3 ? "done" : "busy" };
            },
            shouldStop: (job) => job.status === "done",
            interval: 100,
        });

        await vi.advanceTimersByTimeAsync(0);
        expect(attempts).toEqual([1]);
        await vi.advanceTimersByTimeAsync(99);
        expect(attempts).toEqual([1]);
        await vi.advanceTimersByTimeAsync(101);
        await expect(result).resolves.toEqual({ status: "done" });
        expect(attempts).toEqual([1, 2, 3]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("waits for a truthy result without shouldStop", async () => {
        let isReady = false;
        const result = poll({ run: () => isReady, interval: 10 });
        await vi.advanceTimersByTimeAsync(35);
        isReady = true;
        await vi.advanceTimersByTimeAsync(10);

        await expect(result).resolves.toBe(true);
    });

    it("rejects with a TimeoutError after the timeout and aborts run", async () => {
        const seen: AbortSignal[] = [];
        const result = poll({
            run: ({ signal }) => {
                seen.push(signal);
                return false;
            },
            interval: 100,
            timeout: 250,
        });
        const rejected = expect(result).rejects.toMatchObject({
            name: "TimeoutError",
        });
        await vi.advanceTimersByTimeAsync(1000);
        await rejected;

        expect(seen).toHaveLength(3);
        expect(seen[0]?.aborted).toBe(true);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("rejects with a TimeoutError after the last attempt", async () => {
        const run = vi.fn(() => false);
        const result = poll({ run, interval: 10, maximumAttempts: 3 });
        const rejected = expect(result).rejects.toMatchObject({
            name: "TimeoutError",
            message: "The result did not come within 3 attempts.",
        });
        await vi.advanceTimersByTimeAsync(100);
        await rejected;

        expect(run).toHaveBeenCalledTimes(3);
    });

    it("rejects with the abort reason and stops", async () => {
        const controller = new AbortController();
        const run = vi.fn(() => false);
        const result = poll({ run, interval: 10, signal: controller.signal });
        const rejected = expect(result).rejects.toBe("stop");
        await vi.advanceTimersByTimeAsync(15);
        controller.abort("stop");
        await rejected;
        await vi.advanceTimersByTimeAsync(100);

        expect(run).toHaveBeenCalledTimes(2);
    });

    it("calls no shouldStop once the call has rejected", async () => {
        const controller = new AbortController();
        const shouldStop = vi.fn(() => true);
        const result = poll({
            run: () => new Promise((resolve) => setTimeout(resolve, 20)),
            shouldStop,
            signal: controller.signal,
        });
        const rejected = expect(result).rejects.toBe("stop");
        await vi.advanceTimersByTimeAsync(5);
        controller.abort("stop");
        await rejected;
        await vi.advanceTimersByTimeAsync(100);

        expect(shouldStop).not.toHaveBeenCalled();
    });

    it("rejects with the error of run", async () => {
        const error = new Error("gone");

        await expect(poll({ run: () => Promise.reject(error) })).rejects.toBe(
            error,
        );
    });

    it("throws for a maximumAttempts of 0", async () => {
        await expect(
            poll({ run: () => true, maximumAttempts: 0 }),
        ).rejects.toThrow(
            new RangeError(
                "poll: maximumAttempts must be a positive integer or Infinity, received 0",
            ),
        );
    });
});
