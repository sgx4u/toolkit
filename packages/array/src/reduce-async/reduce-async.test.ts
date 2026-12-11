import { describe, expect, it } from "vitest";
import { reduceAsync } from "./reduce-async.js";

describe("reduceAsync", () => {
    it("reduces left to right and resolves an empty array to the initial value", async () => {
        await expect(
            reduceAsync({
                array: ["a", "b", "c"],
                initialValue: "",
                reducer: async (accumulator, item) => {
                    await new Promise((resolve) => {
                        setTimeout(resolve, 5);
                    });
                    return accumulator + item;
                },
            }),
        ).resolves.toBe("abc");
        await expect(
            reduceAsync({
                array: [],
                initialValue: 4,
                reducer: async (accumulator) => accumulator,
            }),
        ).resolves.toBe(4);
    });

    it("rejects when initialValue is missing", async () => {
        await expect(
            reduceAsync({
                array: [1],
                reducer: async (accumulator: number) => accumulator,
            } as never),
        ).rejects.toThrow(
            'reduceAsync: expected "initialValue" to be provided, but received undefined.',
        );
    });

    it("rejects when the signal aborts before an item", async () => {
        const controller = new AbortController();
        controller.abort();
        await expect(
            reduceAsync({
                array: [],
                initialValue: 0,
                reducer: async (accumulator) => accumulator,
                signal: controller.signal,
            }),
        ).rejects.toBe(controller.signal.reason);

        const during = new AbortController();
        await expect(
            reduceAsync({
                array: [1, 2],
                initialValue: 0,
                signal: during.signal,
                reducer: async (accumulator, item) => {
                    during.abort();
                    return accumulator + item;
                },
            }),
        ).rejects.toBe(during.signal.reason);
    });

    it("rejects when array or reducer is unusable", async () => {
        await expect(
            reduceAsync({
                array: "no" as never,
                initialValue: 0,
                reducer: async (accumulator) => accumulator,
            }),
        ).rejects.toBeInstanceOf(TypeError);
        await expect(
            reduceAsync({
                array: [1],
                initialValue: 0,
                reducer: "no" as never,
            }),
        ).rejects.toBeInstanceOf(TypeError);
    });
});

describe("reduceAsync without an arguments object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "undefined", input: undefined },
    ])("rejects with a type error for $scenario", async ({ input }) => {
        await expect(reduceAsync(input as never)).rejects.toThrow(TypeError);
    });

    it("rejects with the abort reason while a step is still pending", async () => {
        const controller = new AbortController();
        const reason = new Error("stop");
        const pending = reduceAsync({
            array: [1, 2],
            initialValue: 0,
            reducer: () => new Promise<number>(() => {}),
            signal: controller.signal,
        });
        controller.abort(reason);
        await expect(pending).rejects.toBe(reason);
    });

    it("rejects with the reducer's failure", async () => {
        const failure = new Error("bad step");
        await expect(
            reduceAsync({
                array: [1, 2],
                initialValue: 0,
                reducer: async (accumulator, item) => {
                    if (item === 2) throw failure;
                    return accumulator + item;
                },
            }),
        ).rejects.toBe(failure);
    });

    it("runs one step at a time, in order", async () => {
        const events: string[] = [];
        await reduceAsync({
            array: [1, 2, 3],
            initialValue: 0,
            reducer: async (accumulator, item) => {
                events.push(`start ${item}`);
                await new Promise((resolve) => {
                    setTimeout(resolve, 1);
                });
                events.push(`end ${item}`);
                return accumulator + item;
            },
        });
        expect(events).toEqual([
            "start 1",
            "end 1",
            "start 2",
            "end 2",
            "start 3",
            "end 3",
        ]);
    });

    it("rejects a signal that is not an AbortSignal with the shared TypeError", async () => {
        await expect(
            reduceAsync({
                array: [1],
                initialValue: 0,
                reducer: (accumulator: number) => accumulator,
                signal: "nope" as never,
            }),
        ).rejects.toThrow(
            'reduceAsync: expected "signal" to be an AbortSignal, but received "nope".',
        );
    });

    it("keeps the abort reason when the pending step rejects later", async () => {
        const controller = new AbortController();
        const reason = new Error("stop");
        let failStep: (error: Error) => void = () => {};
        const pending = reduceAsync({
            array: [1],
            initialValue: 0,
            reducer: () =>
                new Promise<number>((_resolve, reject) => {
                    failStep = reject;
                }),
            signal: controller.signal,
        });
        controller.abort(reason);
        await expect(pending).rejects.toBe(reason);
        failStep(new Error("late failure"));
        await new Promise((resolve) => {
            setTimeout(resolve, 1);
        });
    });

    it("visits only the starting length when the reducer grows the array", async () => {
        const values = [1, 2, 3];
        let calls = 0;
        const result = await reduceAsync({
            array: values,
            initialValue: 0,
            reducer: (total, value, _index, array) => {
                calls += 1;
                (array as number[]).push(9);
                return total + value;
            },
        });
        expect(result).toBe(6);
        expect(calls).toBe(3);
    });

    it("asks for the arguments object when given a bare array", async () => {
        await expect(reduceAsync([1] as never)).rejects.toThrow(
            new TypeError(
                'reduceAsync: expected "arguments" to be an arguments object such as { array, reducer }, not a bare array, but received an array of length 1.',
            ),
        );
    });

    it("accepts an explicit undefined initialValue", async () => {
        await expect(
            reduceAsync({
                array: [1, 2],
                reducer: (accumulator: number | undefined, item: number) =>
                    (accumulator ?? 0) + item,
                initialValue: undefined,
            }),
        ).resolves.toBe(3);
        await expect(
            reduceAsync({
                array: [],
                reducer: (accumulator: undefined) => accumulator,
                initialValue: undefined,
            }),
        ).resolves.toBeUndefined();
    });
});
