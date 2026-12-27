import { createStore } from "../create-store/create-store.js";
import { describe, expect, it, vi } from "vitest";
import { createObservableValue } from "../create-observable-value/create-observable-value.js";
import { batchUpdates } from "./batch-updates.js";

describe("batchUpdates", () => {
    it("tells each listener once, after the outer batch", () => {
        const value = createObservableValue({ initialValue: 0 });
        const listener = vi.fn();
        value.subscribe(listener);

        const result = batchUpdates(() => {
            value.set(1);
            batchUpdates(() => value.set(2));
            expect(value.get()).toBe(2);
            expect(listener).not.toHaveBeenCalled();
            return "done";
        });

        expect(result).toBe("done");
        expect(listener.mock.calls).toEqual([[2, 0]]);
    });

    it("says nothing of a value that ends where it started", () => {
        const value = createObservableValue({ initialValue: 0 });
        const listener = vi.fn();
        value.subscribe(listener);

        batchUpdates(() => {
            value.set(1);
            value.set(0);
        });

        expect(listener).not.toHaveBeenCalled();
    });

    it("hides a value that is changed again from waitFor", async () => {
        const value = createObservableValue({ initialValue: 0 });
        const passed = value.waitFor((current) => current > 0);

        batchUpdates(() => {
            value.set(1);
            value.set(2);
        });

        await expect(passed).resolves.toBe(2);
    });

    it("keeps the changes and tells them when run throws", () => {
        const value = createObservableValue({ initialValue: 0 });
        const listener = vi.fn();
        value.subscribe(listener);
        const run = (): void => {
            value.set(1);
            throw new Error("run");
        };

        expect(() => batchUpdates(run)).toThrow("run");
        expect(listener).toHaveBeenCalledWith(1, 0);

        value.set(0);
        value.subscribe(() => {
            throw new Error("listener");
        });
        expect(() => batchUpdates(run)).toThrow(AggregateError);
    });

    it("compares the state object of a store, not its fields", () => {
        const store = createStore({ initialState: { isBusy: false } });
        const listener = vi.fn();
        store.subscribe(listener);

        batchUpdates(() => {
            store.setState({ isBusy: true });
            store.setState({ isBusy: false });
        });

        expect(listener.mock.calls).toEqual([
            [{ isBusy: false }, { isBusy: false }],
        ]);
    });
});
