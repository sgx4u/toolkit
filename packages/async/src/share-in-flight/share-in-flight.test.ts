import { describe, expect, it, vi } from "vitest";
import { shareInFlight } from "./share-in-flight.js";

describe("shareInFlight", () => {
    it("runs once for calls together and again afterwards", async () => {
        const run = vi.fn(async (id: string) => ({ id }));
        const load = shareInFlight({ run });
        const [first, second] = await Promise.all([load("a"), load("a")]);
        await load("b");
        await load("a");

        expect(second).toBe(first);
        expect(run).toHaveBeenCalledTimes(3);
    });

    it("gives every caller the same error", async () => {
        const error = new Error("down");
        const load = shareInFlight({
            run: () => Promise.reject(error),
        });
        const both = await Promise.allSettled([load(), load()]);

        expect(both).toEqual([
            { status: "rejected", reason: error },
            { status: "rejected", reason: error },
        ]);
    });

    it("keys by getKey, and forgets with delete and clear", async () => {
        let count = 0;
        const load = shareInFlight({
            run: async (_input: { id: number }) => ++count,
            getKey: ({ id }) => id,
        });
        const first = load({ id: 1 });
        const joined = load({ id: 1 });
        expect(load.delete({ id: 1 })).toBe(true);
        const second = load({ id: 1 });
        load.clear();
        const third = load({ id: 1 });

        expect(await Promise.all([first, joined, second, third])).toEqual([
            1, 1, 2, 3,
        ]);
        expect(load.delete({ id: 1 })).toBe(false);
    });
});
