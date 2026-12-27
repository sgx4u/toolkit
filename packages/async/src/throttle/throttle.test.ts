import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { throttle } from "./throttle.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("throttle", () => {
    it("runs the first call at once and the newest at the end", () => {
        const run = vi.fn((value: number) => value);
        const report = throttle({ run, interval: 100 });

        expect(report(1)).toBe(1);
        expect(report(2)).toBe(1);
        report(3);
        expect(report.isPending()).toBe(true);
        vi.advanceTimersByTime(100);

        expect(run.mock.calls).toEqual([[1], [3]]);
    });

    it("keeps the interval between runs during calls that do not stop", () => {
        const times: number[] = [];
        const start = Date.now();
        const move = throttle({
            run: () => times.push(Date.now() - start),
            interval: 100,
        });
        for (let call = 0; call < 10; call += 1) {
            move();
            vi.advanceTimersByTime(30);
        }
        vi.advanceTimersByTime(500);

        expect(times).toEqual([0, 100, 200, 300]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("waits for the end of the interval without leading", () => {
        const run = vi.fn((value: number) => value);
        const report = throttle({ run, interval: 100, leading: false });
        report(1);
        report(2);
        expect(run).not.toHaveBeenCalled();
        vi.advanceTimersByTime(100);

        expect(run.mock.calls).toEqual([[2]]);
    });

    it("drops calls inside the interval without trailing", () => {
        const run = vi.fn((value: number) => value);
        const report = throttle({ run, interval: 100, trailing: false });
        report(1);
        report(2);
        vi.advanceTimersByTime(100);
        report(3);

        expect(run.mock.calls).toEqual([[1], [3]]);
    });

    it("drops the waiting run on cancel and starts over", () => {
        const run = vi.fn((value: number) => value);
        const report = throttle({ run, interval: 100 });
        report(1);
        report(2);
        report.cancel();
        report(3);
        vi.advanceTimersByTime(500);

        expect(run.mock.calls).toEqual([[1], [3]]);
    });

    it("runs the waiting call on flush and holds the next one back", () => {
        const run = vi.fn((value: number) => value);
        const report = throttle({ run, interval: 100 });
        expect(report.flush()).toBeUndefined();
        report(1);
        report(2);
        expect(report.flush()).toBe(2);
        report(3);

        expect(run.mock.calls).toEqual([[1], [2]]);
        vi.advanceTimersByTime(100);
        expect(run.mock.calls).toEqual([[1], [2], [3]]);
    });

    it("keeps this", () => {
        const report = throttle({
            run: function (this: { id: string }) {
                return this.id;
            },
            interval: 10,
        });

        expect(report.call({ id: "a" })).toBe("a");
        report.call({ id: "b" });
        expect(report.flush()).toBe("b");
    });

    it.each([
        [{ interval: -1 }, "interval must be 0 or more, received -1"],
        [
            { interval: 10, leading: false, trailing: false },
            "trailing must be true when leading is false, received false",
        ],
    ])("throws for %o", (options, message) => {
        expect(() => throttle({ run: () => 1, ...options })).toThrow(
            `throttle: ${message}`,
        );
    });

    it("lets a throw of a delayed run come out of the timer", () => {
        const save = throttle({
            run: (text: string) => {
                throw new Error(`no ${text}`);
            },
            interval: 10,
            leading: false,
        });

        expect(() => save("a")).not.toThrow();
        expect(() => vi.advanceTimersByTime(10)).toThrow("no a");
        expect(save.isPending()).toBe(false);
    });

    it.each(["flush", "cancel"] as const)(
        "starts a whole interval after %s",
        (method) => {
            const run = vi.fn((value: number) => value);
            const report = throttle({ run, interval: 100 });
            report(1);
            vi.advanceTimersByTime(50);
            report(2);
            report[method]();
            report(3);
            report(4);
            const calls = run.mock.calls.length;
            vi.advanceTimersByTime(99);
            expect(run).toHaveBeenCalledTimes(calls);
            vi.advanceTimersByTime(1);

            expect(run).toHaveBeenCalledTimes(calls + 1);
            expect(run).toHaveBeenLastCalledWith(4);
        },
    );
});
