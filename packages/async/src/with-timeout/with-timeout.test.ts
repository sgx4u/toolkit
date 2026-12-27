import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withTimeout } from "./with-timeout.js";

const never = (): Promise<never> => new Promise<never>(() => undefined);

describe("withTimeout", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("resolves with the value and clears its timer", async () => {
        await expect(
            withTimeout({ run: async () => "done", timeout: 1000 }),
        ).resolves.toBe("done");
        expect(vi.getTimerCount()).toBe(0);
    });

    it("keeps the error of run", async () => {
        const error = new Error("down");
        await expect(
            withTimeout({
                run: () => {
                    throw error;
                },
                timeout: 1000,
            }),
        ).rejects.toBe(error);
        expect(vi.getTimerCount()).toBe(0);
    });

    it.each([10, 0, -1, Number.NaN])(
        "rejects with a TimeoutError after %d ms and aborts the signal",
        async (timeout) => {
            let received: AbortSignal | undefined;
            const result = withTimeout({
                run: (signal) => {
                    received = signal;
                    return never();
                },
                timeout,
            });
            const rejected = expect(result).rejects.toMatchObject({
                name: "TimeoutError",
            });

            await vi.advanceTimersByTimeAsync(10);

            await rejected;
            expect(received?.aborted).toBe(true);
        },
    );

    it("does not fire at once for a timeout past the timer limit", async () => {
        const settled = vi.fn();
        void withTimeout({
            run: never,
            timeout: Number.POSITIVE_INFINITY,
        }).catch(settled);

        await vi.advanceTimersByTimeAsync(60_000);

        expect(settled).not.toHaveBeenCalled();
    });

    it("rejects with the reason of the caller signal", async () => {
        const controller = new AbortController();
        const result = withTimeout({
            run: never,
            timeout: 1000,
            signal: controller.signal,
        });
        controller.abort("stop");

        await expect(result).rejects.toBe("stop");
        expect(vi.getTimerCount()).toBe(0);
    });

    it("does not call run for an aborted signal", async () => {
        const run = vi.fn(never);
        await expect(
            withTimeout({
                run,
                timeout: 1000,
                signal: AbortSignal.abort("stop"),
            }),
        ).rejects.toBe("stop");
        expect(run).not.toHaveBeenCalled();
    });
});
