import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { pipeAsync } from "./pipe-async.js";

describe("pipeAsync", () => {
    it("awaits the value and each step, with their types", async () => {
        const next = await pipeAsync(
            Promise.resolve("7"),
            async (id) => ({ id: Number(id) }),
            (user) => user.id + 1,
        );

        expectTypeOf(next).toEqualTypeOf<number>();
        expect(next).toBe(8);
    });

    it("resolves with the value with no step", async () => {
        await expect(pipeAsync(1)).resolves.toBe(1);
    });

    it("takes any number of steps of one type", async () => {
        const add = async (value: number): Promise<number> => value + 1;

        await expect(
            pipeAsync(0, ...Array.from({ length: 12 }, () => add)),
        ).resolves.toBe(12);
    });

    it("rejects with the error of the value and runs no step", async () => {
        const step = vi.fn();

        await expect(
            pipeAsync(Promise.reject(new Error("value")), step),
        ).rejects.toThrow("value");
        expect(step).not.toHaveBeenCalled();
    });

    it("ends the chain at the first error", async () => {
        const after = vi.fn();

        await expect(
            pipeAsync(
                1,
                () => {
                    throw new Error("step");
                },
                after,
            ),
        ).rejects.toThrow("step");
        expect(after).not.toHaveBeenCalled();
    });
});
