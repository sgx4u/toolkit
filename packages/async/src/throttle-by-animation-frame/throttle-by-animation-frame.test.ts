import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { throttleByAnimationFrame } from "./throttle-by-animation-frame.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("throttleByAnimationFrame without frames", () => {
    beforeEach(() => vi.stubGlobal("requestAnimationFrame", undefined));

    it("runs the newest call after 16 milliseconds", () => {
        const run = vi.fn((top: number) => top);
        const show = throttleByAnimationFrame(run);
        expect(show(10)).toBeUndefined();
        show(20);
        vi.advanceTimersByTime(15);
        expect(run).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);

        expect(run.mock.calls).toEqual([[20]]);
        expect(show(30)).toBe(20);
        vi.advanceTimersByTime(16);
        expect(run.mock.calls).toEqual([[20], [30]]);
    });

    it("drops the waiting run on cancel", () => {
        const run = vi.fn();
        const show = throttleByAnimationFrame(run);
        show();
        expect(show.isPending()).toBe(true);
        show.cancel();
        show.cancel();
        expect(show.isPending()).toBe(false);
        vi.advanceTimersByTime(100);

        expect(run).not.toHaveBeenCalled();
        expect(vi.getTimerCount()).toBe(0);
        show();
        vi.advanceTimersByTime(16);
        expect(run).toHaveBeenCalledOnce();
    });

    it("runs the waiting call on flush, one time", () => {
        const run = vi.fn((top: number) => top);
        const show = throttleByAnimationFrame(run);
        show(1);

        expect(show.flush()).toBe(1);
        expect(show.flush()).toBe(1);
        vi.advanceTimersByTime(100);
        expect(run).toHaveBeenCalledOnce();
    });

    it("gives a call after a flush a whole frame", () => {
        const run = vi.fn();
        const show = throttleByAnimationFrame(run);
        show();
        vi.advanceTimersByTime(10);
        show.flush();
        show();
        vi.advanceTimersByTime(15);
        expect(run).toHaveBeenCalledOnce();
        vi.advanceTimersByTime(1);

        expect(run).toHaveBeenCalledTimes(2);
    });
});

describe("throttleByAnimationFrame with frames", () => {
    it("asks for one frame for many calls, and cancels it", () => {
        const frames: (() => void)[] = [];
        const request = vi.fn((callback: () => void) => frames.push(callback));
        const cancel = vi.fn();
        vi.stubGlobal("requestAnimationFrame", request);
        vi.stubGlobal("cancelAnimationFrame", cancel);
        const run = vi.fn(function (this: { id: string }, top: number) {
            return `${this.id}${top}`;
        });
        const show = throttleByAnimationFrame(run);

        show.call({ id: "a" }, 1);
        show.call({ id: "b" }, 2);
        expect(request).toHaveBeenCalledOnce();
        frames[0]!();
        expect(run).toHaveLastReturnedWith("b2");

        show.call({ id: "c" }, 3);
        show.cancel();
        expect(cancel).toHaveBeenCalledWith(2);
    });
});
