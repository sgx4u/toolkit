import { afterEach, describe, expect, it, vi } from "vitest";
import { collectCalls } from "../collect-calls/collect-calls.js";
import { createBatcher } from "../create-batcher/create-batcher.js";
import { debounceAsync } from "../debounce-async/debounce-async.js";
import { debounceByKey } from "../debounce-by-key/debounce-by-key.js";
import { debounce } from "../debounce/debounce.js";
import { throttle } from "../throttle/throttle.js";

/** The longest delay a timer keeps. A longer one runs at once. */
const longestDelay = 2_147_483_647;

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe("a wait without an end", () => {
    it("starts no timer longer than a timer can be", () => {
        vi.useFakeTimers();
        const timer = vi.spyOn(globalThis, "setTimeout");
        const run = vi.fn();
        const wait = Number.POSITIVE_INFINITY;
        debounce({ run, wait })();
        debounce({ run, wait, maximumWait: wait })();
        debounceByKey({ run, wait, getKey: () => "a" })();
        void debounceAsync({ run: async () => run(), wait })();
        const throttled = throttle({ run: () => undefined, interval: wait });
        throttled();
        throttled();
        collectCalls({ run, wait })(1);
        void createBatcher({ loadMany: async () => [run()], wait })(1);
        vi.advanceTimersByTime(1000);
        expect(timer.mock.calls.length).toBeGreaterThanOrEqual(7);
        for (const [, delay] of timer.mock.calls) {
            expect(delay).toBeLessThanOrEqual(longestDelay);
        }
        expect(run).not.toHaveBeenCalled();
    });

    it("cuts a large maximumWait instead of running at once", () => {
        vi.useFakeTimers();
        const timer = vi.spyOn(globalThis, "setTimeout");
        const run = vi.fn();
        debounce({ run, wait: 1000, maximumWait: 3e9 })();
        expect(timer.mock.calls.map(([, delay]) => delay)).toEqual([
            1000,
            longestDelay,
        ]);
    });
});
