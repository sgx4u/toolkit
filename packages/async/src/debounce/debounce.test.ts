import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { debounce } from "./debounce.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("debounce", () => {
    it("runs once, with the newest arguments, after the calls stop", () => {
        const run = vi.fn((text: string) => text);
        const save = debounce({ run, wait: 100 });

        save("a");
        vi.advanceTimersByTime(99);
        save("ab");
        vi.advanceTimersByTime(99);
        expect(run).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);

        expect(run.mock.calls).toEqual([["ab"]]);
        expect(save("abc")).toBe("ab");
    });

    it("runs at once with leading, and once for a single call", () => {
        const run = vi.fn((value: number) => value);
        const click = debounce({ run, wait: 100, leading: true });

        expect(click(1)).toBe(1);
        vi.advanceTimersByTime(100);
        expect(run).toHaveBeenCalledOnce();

        click(2);
        click(3);
        vi.advanceTimersByTime(100);
        expect(run.mock.calls).toEqual([[1], [2], [3]]);
    });

    it("drops later calls with leading only", () => {
        const run = vi.fn((value: number) => value);
        const click = debounce({
            run,
            wait: 100,
            leading: true,
            trailing: false,
        });
        click(1);
        click(2);
        expect(click.isPending()).toBe(false);
        vi.advanceTimersByTime(100);
        click(3);

        expect(run.mock.calls).toEqual([[1], [3]]);
    });

    it("runs every maximumWait during calls that do not stop", () => {
        const times: number[] = [];
        const start = Date.now();
        const move = debounce({
            run: () => times.push(Date.now() - start),
            wait: 100,
            maximumWait: 250,
        });
        for (let call = 0; call < 12; call += 1) {
            move();
            vi.advanceTimersByTime(50);
        }
        vi.advanceTimersByTime(100);

        expect(times).toEqual([250, 500, 650]);
    });

    it("leads again after maximumWait with leading only", () => {
        const run = vi.fn();
        const move = debounce({
            run,
            wait: 100,
            leading: true,
            trailing: false,
            maximumWait: 100,
        });
        for (let call = 0; call < 6; call += 1) {
            move();
            vi.advanceTimersByTime(50);
        }

        expect(run).toHaveBeenCalledTimes(3);
    });

    it("drops the waiting run on cancel", () => {
        const run = vi.fn();
        const save = debounce({ run, wait: 100, maximumWait: 200 });
        save();
        save.cancel();
        vi.advanceTimersByTime(500);

        expect(run).not.toHaveBeenCalled();
        expect(save.isPending()).toBe(false);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("runs the waiting call on flush, one time", () => {
        const run = vi.fn((value: number) => value * 2);
        const save = debounce({ run, wait: 100 });

        expect(save.flush()).toBeUndefined();
        save(2);
        expect(save.isPending()).toBe(true);
        expect(save.flush()).toBe(4);
        expect(save.flush()).toBe(4);
        vi.advanceTimersByTime(100);

        expect(run).toHaveBeenCalledOnce();
    });

    it("keeps the this of the newest call", () => {
        const seen: string[] = [];
        const touch = debounce({
            run: function (this: { id: string }) {
                seen.push(this.id);
            },
            wait: 10,
        });
        touch.call({ id: "a" });
        touch.call({ id: "b" });
        vi.advanceTimersByTime(10);

        expect(seen).toEqual(["b"]);
    });

    it("lets run call it again", () => {
        const run = vi.fn((count: number) => {
            if (count < 3) step(count + 1);
        });
        const step: (count: number) => void = debounce({ run, wait: 10 });
        step(1);
        vi.advanceTimersByTime(30);

        expect(run.mock.calls).toEqual([[1], [2], [3]]);
    });

    it.each([
        [{ wait: -1 }, "wait must be 0 or more, received -1"],
        [{ wait: Number.NaN }, "wait must be 0 or more, received NaN"],
        [
            { wait: 100, maximumWait: 50 },
            "maximumWait must be 100 or more, received 50",
        ],
        [
            { wait: 100, trailing: false },
            "trailing must be true when leading is false, received false",
        ],
    ])("throws for %o", (options, message) => {
        expect(() => debounce({ run: () => 1, ...options })).toThrow(
            `debounce: ${message}`,
        );
    });

    it("lets a throw of a delayed run come out of the timer", () => {
        const save = debounce({
            run: (text: string) => {
                throw new Error(`no ${text}`);
            },
            wait: 10,
        });

        expect(() => save("a")).not.toThrow();
        expect(() => vi.advanceTimersByTime(10)).toThrow("no a");
        expect(save.isPending()).toBe(false);
    });

    it("counts maximumWait anew after cancel", () => {
        const run = vi.fn();
        const save = debounce({ run, wait: 100, maximumWait: 150 });
        save();
        vi.advanceTimersByTime(50);
        save.cancel();
        for (let call = 0; call < 2; call += 1) {
            save();
            vi.advanceTimersByTime(70);
        }
        save();
        vi.advanceTimersByTime(9);
        expect(run).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);

        expect(run).toHaveBeenCalledOnce();
    });

    it("keeps the quiet time on a flush when nothing waits", () => {
        const run = vi.fn((value: number) => value);
        const click = debounce({
            run,
            wait: 100,
            leading: true,
            trailing: false,
        });
        click(1);
        click.flush();
        click(2);

        expect(run.mock.calls).toEqual([[1]]);
    });

    it("starts no second timer without a maximumWait", () => {
        debounce({ run: () => 1, wait: 100 })();

        expect(vi.getTimerCount()).toBe(1);
    });
});
