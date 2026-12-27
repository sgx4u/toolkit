import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sleep } from "./sleep.js";

describe("sleep", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("resolves after the duration, not before", async () => {
        const done = vi.fn();
        void sleep(100).then(done);
        void sleep({ duration: 100 }).then(done);

        await vi.advanceTimersByTimeAsync(99);
        expect(done).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        expect(done).toHaveBeenCalledTimes(2);
    });

    it("rejects with the abort reason and clears the timer", async () => {
        const controller = new AbortController();
        const slept = sleep({ duration: 1000, signal: controller.signal });
        controller.abort("stopped");

        await expect(slept).rejects.toBe("stopped");
        expect(vi.getTimerCount()).toBe(0);
    });

    it("rejects at once for a signal that has aborted", async () => {
        await expect(
            sleep({ duration: 10, signal: AbortSignal.abort("early") }),
        ).rejects.toBe("early");
    });

    it.each([-5, Number.NaN])("reads %s as 0", async (duration) => {
        const slept = sleep(duration);
        await vi.advanceTimersByTimeAsync(0);

        await expect(slept).resolves.toBeUndefined();
    });

    it("waits longer than one timer can", async () => {
        vi.useFakeTimers();
        const day = 86_400_000;
        let isDone = false;
        void sleep(40 * day).then(() => {
            isDone = true;
        });

        await vi.advanceTimersByTimeAsync(39 * day);
        expect(isDone).toBe(false);
        await vi.advanceTimersByTimeAsync(day);
        expect(isDone).toBe(true);
        vi.useRealTimers();
    });

    it("waits for the signal when the duration is Infinity", async () => {
        await expect(
            sleep({
                duration: Number.POSITIVE_INFINITY,
                signal: AbortSignal.timeout(5),
            }),
        ).rejects.toMatchObject({ name: "TimeoutError" });
    });
});
