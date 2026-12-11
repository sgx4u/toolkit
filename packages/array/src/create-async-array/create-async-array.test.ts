import { describe, expect, it } from "vitest";
import { createAsyncArray } from "./create-async-array.js";

describe("createAsyncArray", () => {
    it("binds concurrency and lets a call override it", async () => {
        let maxInFlight = 0;
        let inFlight = 0;
        const arrays = createAsyncArray({ concurrency: 1 });
        await arrays.mapAsync({
            array: [1, 2, 3, 4],
            mapper: async (item: number) => {
                inFlight += 1;
                maxInFlight = Math.max(maxInFlight, inFlight);
                await new Promise((resolve) => {
                    setTimeout(resolve, 5);
                });
                inFlight -= 1;
                return item;
            },
        });
        expect(maxInFlight).toBe(1);

        maxInFlight = 0;
        await arrays.mapAsync({
            array: [1, 2, 3, 4],
            concurrency: 4,
            mapper: async (item: number) => {
                inFlight += 1;
                maxInFlight = Math.max(maxInFlight, inFlight);
                await new Promise((resolve) => {
                    setTimeout(resolve, 5);
                });
                inFlight -= 1;
                return item;
            },
        });
        expect(maxInFlight).toBeGreaterThan(1);
    });

    it("rejects invalid config and freezes the toolkit", () => {
        expect(Object.isFrozen(createAsyncArray())).toBe(true);
        expect(() => createAsyncArray({ concurrency: 0 })).toThrow(
            new RangeError(
                'createAsyncArray: expected "config.concurrency" to be a positive finite integer or Infinity, but received 0.',
            ),
        );
        expect(() =>
            createAsyncArray({ nulls: "middle" as unknown as "first" }),
        ).toThrow(
            new RangeError(
                'createAsyncArray: expected "config.nulls" to be "first" or "last", but received "middle".',
            ),
        );
    });
});

describe("createAsyncArray bound functions with input that is not an object", () => {
    it.each([
        { scenario: "null", input: null },
        { scenario: "a number", input: 5 },
        { scenario: "an array", input: [1] },
    ])("passes $scenario through unchanged", async ({ input }) => {
        const arrays = createAsyncArray({ concurrency: 2 });
        await expect(arrays.mapAsync(input as never)).rejects.toThrow(
            TypeError,
        );
    });

    it("keeps argument fields that the object inherits, as the standalone functions do", async () => {
        class Arguments {
            get array(): number[] {
                return [1, 2];
            }
            get mapper(): (value: number) => number {
                return (value) => value * 2;
            }
        }
        await expect(
            createAsyncArray({ concurrency: 2 }).mapAsync(
                new Arguments() as never,
            ),
        ).resolves.toEqual([2, 4]);
    });

    it("binds concurrency onto a frozen argument object with an explicit undefined field", async () => {
        const input = Object.freeze({
            array: [1, 2],
            mapper: (value: number) => value * 2,
            concurrency: undefined,
        });
        await expect(
            createAsyncArray({ concurrency: 2 }).mapAsync(input as never),
        ).resolves.toEqual([2, 4]);
    });
});
