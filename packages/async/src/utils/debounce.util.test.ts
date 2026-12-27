import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDebounced } from "./debounce.util.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("createDebounced", () => {
    it("runs the newest call after a quiet time", () => {
        const run = vi.fn((text: string) => text);
        const debounced = createDebounced({
            run,
            wait: 10,
            isLeading: false,
            isTrailing: true,
            maximumWait: Number.POSITIVE_INFINITY,
        });

        debounced("a");
        debounced("b");
        vi.advanceTimersByTime(10);

        expect(run.mock.calls).toEqual([["b"]]);
        expect(vi.getTimerCount()).toBe(0);
    });
});
