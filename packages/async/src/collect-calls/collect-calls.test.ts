import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { collectCalls } from "./collect-calls.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("collectCalls", () => {
    it("runs the group after wait from its first item", () => {
        const run = vi.fn((items: number[]) => items.length);
        const collect = collectCalls({ run, wait: 100 });
        collect(1);
        vi.advanceTimersByTime(60);
        collect(2);
        expect(collect.size).toBe(2);
        vi.advanceTimersByTime(40);
        collect(3);
        vi.advanceTimersByTime(100);

        expect(run.mock.calls).toEqual([[[1, 2]], [[3]]]);
        expect(collect.size).toBe(0);
    });

    it("runs a full group at once", () => {
        const run = vi.fn((items: number[]) => items);
        const collect = collectCalls({ run, wait: 100, maximumSize: 2 });
        collect(1);
        collect(2);
        collect(3);

        expect(run.mock.calls).toEqual([[[1, 2]]]);
        expect(collect.size).toBe(1);
        vi.advanceTimersByTime(100);
        expect(run.mock.calls).toEqual([[[1, 2]], [[3]]]);
    });

    it("throws the error of run from the call that fills the group", () => {
        const collect = collectCalls({
            run: () => {
                throw new Error("down");
            },
            wait: 100,
            maximumSize: 1,
        });

        expect(() => collect(1)).toThrow("down");
    });

    it("throws the error of run from flush and drops the group", () => {
        const collect = collectCalls({
            run: () => {
                throw new Error("down");
            },
            wait: 100,
        });
        collect(1);

        expect(() => collect.flush()).toThrow("down");
        expect(collect.size).toBe(0);
    });

    it("throws the error of run out of the timer", () => {
        const collect = collectCalls({
            run: () => {
                throw new Error("down");
            },
            wait: 100,
        });
        collect(1);

        expect(() => vi.advanceTimersByTime(100)).toThrow("down");
        expect(collect.size).toBe(0);
    });

    it("does not pass a rejection of run to the call that fills the group", () => {
        const handled = vi.fn();
        const collect = collectCalls({
            run: () => {
                const sent = Promise.reject(new Error("down"));
                sent.catch(handled);

                return sent;
            },
            wait: 100,
            maximumSize: 1,
        });

        expect(() => collect(1)).not.toThrow();
    });

    it("returns what run returns on flush, and skips an empty group", () => {
        const run = vi.fn((items: string[]) => items.join());
        const collect = collectCalls({ run, wait: 100 });

        expect(collect.flush()).toBeUndefined();
        collect("a");
        expect(collect.flush()).toBe("a");
        vi.advanceTimersByTime(500);
        expect(run).toHaveBeenCalledOnce();
    });

    it("drops the items on cancel", () => {
        const run = vi.fn((items: number[]) => items);
        const collect = collectCalls({ run, wait: 100 });
        collect(1);
        collect.cancel();
        vi.advanceTimersByTime(500);

        expect(run).not.toHaveBeenCalled();
        expect(collect.size).toBe(0);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("keeps an item that run adds for the next group", () => {
        const groups: number[][] = [];
        const collect: (item: number) => void = collectCalls({
            run: (items: number[]) => {
                groups.push(items);
                if (items[0] === 1) collect(2);
            },
            wait: 10,
        });
        collect(1);
        vi.advanceTimersByTime(20);

        expect(groups).toEqual([[1], [2]]);
    });

    it.each([
        [{ wait: -1 }, "wait must be 0 or more, received -1"],
        [
            { wait: 1, maximumSize: 0 },
            "maximumSize must be a positive integer or Infinity, received 0",
        ],
        [
            { wait: 1, maximumSize: 1.5 },
            "maximumSize must be a positive integer or Infinity, received 1.5",
        ],
    ])("throws for %o", (options, message) => {
        expect(() => collectCalls({ run: () => 1, ...options })).toThrow(
            `collectCalls: ${message}`,
        );
    });

    it("collects for the whole wait after a flush", () => {
        const run = vi.fn((items: number[]) => items);
        const collect = collectCalls({ run, wait: 100 });
        collect(1);
        vi.advanceTimersByTime(50);
        collect.flush();
        collect(2);
        vi.advanceTimersByTime(99);
        expect(run.mock.calls).toEqual([[[1]]]);
        vi.advanceTimersByTime(1);

        expect(run.mock.calls).toEqual([[[1]], [[2]]]);
    });
});
