import { createStateMachine } from "../create-state-machine/create-state-machine.js";
import { describe, expect, it, vi } from "vitest";
import { batchUpdates } from "../batch-updates/batch-updates.js";
import { createObservableValue } from "../create-observable-value/create-observable-value.js";
import { createStore } from "../create-store/create-store.js";
import { createComputedValue } from "./create-computed-value.js";

describe("createComputedValue", () => {
    it("computes from values and stores, only when one changed", () => {
        const price = createObservableValue({ initialValue: 100 });
        const cart = createStore({ initialState: { quantity: 2 } });
        const compute = vi.fn(
            (amount: number, { quantity }: { quantity: number }) =>
                amount * quantity,
        );
        const total = createComputedValue({
            sources: [price, cart],
            compute,
        });
        expect(compute).not.toHaveBeenCalled();

        expect(total.get()).toBe(200);
        expect(total.get()).toBe(200);
        createObservableValue({ initialValue: 0 }).set(1);
        expect(total.get()).toBe(200);
        expect(compute).toHaveBeenCalledTimes(1);

        price.set(150);
        expect(total.get()).toBe(300);
        expect(compute).toHaveBeenCalledTimes(2);
    });

    it("tells listeners once for a change of several sources", () => {
        const left = createObservableValue({ initialValue: 1 });
        const right = createObservableValue({ initialValue: 2 });
        const sum = createComputedValue({
            sources: [left, right],
            compute: (a, b) => a + b,
        });
        const listener = vi.fn();
        sum.subscribe(listener);

        batchUpdates(() => {
            left.set(10);
            right.set(20);
        });

        expect(listener.mock.calls).toEqual([[30, 3]]);
    });

    it("never shows a listener a mix of old and new values", () => {
        const source = createObservableValue({ initialValue: 1 });
        const double = createComputedValue({
            sources: [source],
            compute: (value) => value * 2,
        });
        const both = createComputedValue({
            sources: [source, double],
            compute: (value, twice) => `${value}:${twice}`,
        });
        const seen: string[] = [];
        source.subscribe(() => seen.push(both.get()));
        both.subscribe((value) => seen.push(value));
        double.subscribe((value) => seen.push(`double ${value}`));

        source.set(2);

        expect(seen).toEqual(["2:4", "2:4", "double 4"]);
    });

    it("listens to its sources only while something listens to it", () => {
        const source = createObservableValue({ initialValue: 1 });
        const compute = vi.fn((value: number) => value % 2);
        const odd = createComputedValue({ sources: [source], compute });
        const label = createComputedValue({
            sources: [odd],
            compute: (value) => (value === 1 ? "odd" : "even"),
        });
        const listener = vi.fn();
        const stop = label.subscribe(listener);
        const stopSecond = label.subscribe(() => undefined);

        source.set(3);
        source.set(4);
        expect(listener.mock.calls).toEqual([["even", "odd"]]);

        stop();
        stopSecond();
        compute.mockClear();
        source.set(5);
        expect(compute).not.toHaveBeenCalled();
        expect(label.get()).toBe("odd");
    });

    it("keeps the earlier result when isEqual says so", () => {
        const source = createObservableValue({ initialValue: [1, 2] });
        const size = createComputedValue({
            sources: [source],
            compute: (items) => ({ size: items.length }),
            isEqual: (left, right) => left.size === right.size,
        });
        const listener = vi.fn();
        size.subscribe(listener);
        const first = size.get();

        source.set([3, 4]);

        expect(size.get()).toBe(first);
        expect(listener).not.toHaveBeenCalled();
    });

    it("reports what compute throws and works again afterwards", () => {
        const onError = vi.fn();
        const source = createObservableValue({ initialValue: "1" });
        const parsed = createComputedValue({
            sources: [source],
            compute: (text) => JSON.parse(text) as number,
            onError,
        });
        const listener = vi.fn();
        parsed.subscribe(listener);

        source.set("{");
        expect(onError).toHaveBeenCalledTimes(1);
        expect(() => parsed.get()).toThrow(SyntaxError);

        source.set("2");
        expect(listener.mock.calls).toEqual([[2, 1]]);
    });

    it("throws from subscribe when compute throws, and keeps no listener", () => {
        const source = createObservableValue({ initialValue: "{" });
        const compute = vi.fn((text: string) => JSON.parse(text) as number);
        const parsed = createComputedValue({ sources: [source], compute });

        expect(() => parsed.subscribe(() => undefined)).toThrow(SyntaxError);
        compute.mockClear();
        source.set("[");
        expect(compute).not.toHaveBeenCalled();
    });

    it("waits for a computed value", async () => {
        const source = createObservableValue({ initialValue: 1 });
        const double = createComputedValue({
            sources: [source],
            compute: (value) => value * 2,
        });
        const big = double.waitFor((value) => value > 4);

        source.set(3);

        await expect(big).resolves.toBe(6);
    });

    it("stays quick on many layers built on each other", () => {
        const source = createObservableValue({ initialValue: 1 });
        const createSum = (
            a: { get: () => number },
            b: { get: () => number },
        ) =>
            createComputedValue({
                sources: [a, b],
                compute: (x, y) => (x + y) % 1000,
            });
        let left = createSum(source, source);
        let right = createSum(source, source);
        for (let layer = 0; layer < 40; layer += 1) {
            [left, right] = [createSum(left, right), createSum(right, left)];
        }
        const listener = vi.fn();
        left.subscribe(listener);

        source.set(2);

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it("refuses a source that is not from this package", () => {
        expect(() =>
            createComputedValue({
                sources: [{ get: () => 1 }],
                compute: (value) => value,
            }),
        ).toThrow(TypeError);
    });

    it("reads the state name of a state machine", () => {
        const machine = createStateMachine<"off" | "on", { count: number }>({
            initialState: "off",
            initialContext: { count: 0 },
            states: {
                off: { on: { flip: "on" } },
                on: {
                    on: {
                        flip: "off",
                        add: {
                            action: ({ context }) => ({
                                count: context.count + 1,
                            }),
                        },
                    },
                },
            },
        });
        const compute = vi.fn((state: "off" | "on") => state === "on");
        const isOn = createComputedValue({ sources: [machine], compute });
        const listener = vi.fn();
        isOn.subscribe(listener);

        machine.send({ type: "flip" });
        machine.send({ type: "add" });

        expect(isOn.get()).toBe(true);
        expect(listener.mock.calls).toEqual([[true, false]]);
        expect(compute).toHaveBeenCalledTimes(2);
    });
});
