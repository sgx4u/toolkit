import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { debounceByKey } from "./debounce-by-key.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** A save of rows, with what it was called with. */
function createSave() {
    const run = vi.fn((id: number, text: string) => `${id}:${text}`);
    const save = debounceByKey({ run, getKey: (id) => id, wait: 100 });

    return { run, save };
}

describe("debounceByKey", () => {
    it("gives each key its own timer", () => {
        const { run, save } = createSave();
        save(1, "a");
        vi.advanceTimersByTime(60);
        save(2, "b");
        vi.advanceTimersByTime(40);
        expect(run.mock.calls).toEqual([[1, "a"]]);
        expect(save.isPending(1)).toBe(false);
        expect(save.isPending(2)).toBe(true);
        vi.advanceTimersByTime(60);

        expect(run.mock.calls).toEqual([
            [1, "a"],
            [2, "b"],
        ]);
        expect(save.isPending()).toBe(false);
    });

    it("cancels one key or every key", () => {
        const { run, save } = createSave();
        save(1, "a");
        save(2, "b");
        save.cancel(1);
        expect(save.isPending(1)).toBe(false);
        expect(save.isPending()).toBe(true);
        save.cancel();
        save.cancel(9);
        expect(save.isPending()).toBe(false);
        vi.advanceTimersByTime(500);

        expect(run).not.toHaveBeenCalled();
        expect(vi.getTimerCount()).toBe(0);
    });

    it("flushes one key or every key", () => {
        const { run, save } = createSave();
        save(1, "a");
        save(2, "b");
        save(3, "c");

        expect(save.flush(2)).toEqual(["2:b"]);
        expect(save.flush(2)).toEqual([]);
        expect(save.flush()).toEqual(["1:a", "3:c"]);
        expect(run).toHaveBeenCalledTimes(3);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("flushes every key when a run throws, then throws the first error", () => {
        const run = vi.fn((id: number) => {
            if (id < 3) throw new Error(`row ${id}`);
        });
        const save = debounceByKey({ run, getKey: (id) => id, wait: 100 });
        save(1);
        save(2);
        save(3);

        expect(() => save.flush()).toThrow("row 1");
        expect(run.mock.calls).toEqual([[1], [2], [3]]);
        expect(save.isPending()).toBe(false);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("takes undefined as a key of its own", () => {
        const run = vi.fn((id: number | undefined) => id);
        const save = debounceByKey({ run, getKey: (id) => id, wait: 10 });
        save(undefined);
        save(1);
        save.cancel(undefined);
        vi.advanceTimersByTime(10);

        expect(run.mock.calls).toEqual([[1]]);
    });

    it("leaves out a run that an earlier one cancelled", () => {
        const save = debounceByKey({
            run: (id: number): number => {
                save.cancel(2);

                return id;
            },
            getKey: (id) => id,
            wait: 10,
        });
        save(1);
        save(2);

        expect(save.flush()).toEqual([1]);
    });

    it("keeps a call that run makes for its own key", () => {
        const run = vi.fn((count: number) => {
            if (count < 2) save(count + 1);
        });
        const save: (count: number) => void = debounceByKey({
            run,
            getKey: () => "one",
            wait: 10,
        });
        save(1);
        vi.advanceTimersByTime(20);

        expect(run.mock.calls).toEqual([[1], [2]]);
    });

    it("runs a key within maximumWait and keeps this", () => {
        const seen: string[] = [];
        const save = debounceByKey({
            run: function (this: { name: string }, id: number) {
                seen.push(`${this.name}${id}`);
            },
            getKey: function (this: { name: string }, id: number) {
                return `${this.name}${id}`;
            },
            wait: 100,
            maximumWait: 150,
        });
        for (let call = 0; call < 3; call += 1) {
            save.call({ name: "row" }, 1);
            vi.advanceTimersByTime(60);
        }

        expect(seen).toEqual(["row1"]);
    });

    it.each([
        [{ wait: -1 }, "wait must be 0 or more, received -1"],
        [
            { wait: 10, maximumWait: 1 },
            "maximumWait must be 10 or more, received 1",
        ],
    ])("throws for %o", (options, message) => {
        expect(() =>
            debounceByKey({ run: () => 1, getKey: () => 1, ...options }),
        ).toThrow(`debounceByKey: ${message}`);
    });

    it("leaves no timer behind after a run at maximumWait", () => {
        const run = vi.fn((id: number) => id);
        const save = debounceByKey({
            run,
            getKey: (id) => id,
            wait: 100,
            maximumWait: 150,
        });
        save(1);
        vi.advanceTimersByTime(90);
        save(1);
        vi.advanceTimersByTime(60);

        expect(run).toHaveBeenCalledOnce();
        expect(vi.getTimerCount()).toBe(0);
    });

    it("runs a key once, with its newest call, after the calls stop", () => {
        const { run, save } = createSave();
        save(1, "a");
        vi.advanceTimersByTime(60);
        save(1, "b");
        vi.advanceTimersByTime(99);
        expect(run).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);

        expect(run.mock.calls).toEqual([[1, "b"]]);
    });
});
