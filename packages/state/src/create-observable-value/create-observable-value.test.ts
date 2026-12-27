import { describe, expect, it, vi } from "vitest";
import { createObservableValue } from "./create-observable-value.js";

describe("createObservableValue", () => {
    it("tells listeners the new value and the one before", () => {
        const { get, set, update, subscribe } = createObservableValue({
            initialValue: 1,
        });
        const listener = vi.fn();
        const stop = subscribe(listener);

        set(2);
        set(2);
        update((value) => value + 1);
        stop();
        stop();
        set(10);

        expect(listener.mock.calls).toEqual([
            [2, 1],
            [3, 2],
        ]);
        expect(get()).toBe(10);
    });

    it("keeps the value when isEqual says it is the same", () => {
        const first = { id: 1 };
        const value = createObservableValue({
            initialValue: first,
            isEqual: (left, right) => left.id === right.id,
        });
        const listener = vi.fn();
        value.subscribe(listener);

        value.set({ id: 1 });

        expect(value.get()).toBe(first);
        expect(listener).not.toHaveBeenCalled();
    });

    it("gives each listener the values in order when one sets again", () => {
        const value = createObservableValue({ initialValue: 0 });
        const seen: string[] = [];
        value.subscribe((next) => {
            seen.push(`first ${next}`);
            if (next === 1) value.set(2);
        });
        value.subscribe((next) => seen.push(`second ${next}`));

        value.set(1);

        expect(seen).toEqual(["first 1", "second 1", "first 2", "second 2"]);
    });

    it("still calls a listener that an earlier one removes in the round", () => {
        const value = createObservableValue({ initialValue: 0 });
        const removed = vi.fn();
        value.subscribe(() => stop());
        const stop = value.subscribe(removed);

        value.set(1);
        value.set(2);

        expect(removed).toHaveBeenCalledExactlyOnceWith(1, 0);
    });

    it("stops listeners that change the value without end", () => {
        const value = createObservableValue({ initialValue: 0 });
        const stop = value.subscribe((next) => value.set(next + 1));

        expect(() => value.set(1)).toThrow("10000 times");

        stop();
        const listener = vi.fn();
        value.subscribe(listener);
        value.set(-1);
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it("runs every listener and then throws", () => {
        const value = createObservableValue({ initialValue: 0 });
        const last = vi.fn();
        value.subscribe(() => {
            throw new Error("bad");
        });
        value.subscribe(last);

        expect(() => value.set(1)).toThrow("bad");
        expect(last).toHaveBeenCalledWith(1, 0);
        expect(value.get()).toBe(1);
    });

    it("gives errors and rejections to onError", async () => {
        const onError = vi.fn();
        const value = createObservableValue({ initialValue: 0, onError });
        value.subscribe(() => {
            throw "thrown";
        });
        value.subscribe(async () => {
            throw "rejected";
        });

        value.set(1);
        await Promise.resolve();

        expect(onError.mock.calls).toEqual([["thrown"], ["rejected"]]);
    });

    it("waits for a value that passes, the current one included", async () => {
        const value = createObservableValue({ initialValue: 1 });
        await expect(value.waitFor((next) => next === 1)).resolves.toBe(1);

        const later = value.waitFor((next) => next > 2);
        value.set(2);
        value.set(3);

        await expect(later).resolves.toBe(3);
    });

    it("rejects a wait on an abort or a failing predicate", async () => {
        const value = createObservableValue({ initialValue: 1 });
        const controller = new AbortController();
        const predicate = vi.fn(() => false);
        const aborted = value.waitFor(predicate, controller.signal);
        controller.abort(new Error("stop"));
        await expect(aborted).rejects.toThrow("stop");
        await expect(
            value.waitFor(() => true, controller.signal),
        ).rejects.toThrow("stop");

        const failing = value.waitFor((next) => {
            if (next > 1) throw new Error("predicate");
            return false;
        });
        value.set(2);
        await expect(failing).rejects.toThrow("predicate");

        predicate.mockClear();
        value.set(3);
        expect(predicate).not.toHaveBeenCalled();
    });
});
