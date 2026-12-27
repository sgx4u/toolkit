import { describe, expect, it, vi } from "vitest";
import { createInFlight } from "./in-flight.util.js";

describe("createInFlight", () => {
    it("shares a running call and starts again after it settles", async () => {
        const calls = createInFlight<number>();
        const load = vi.fn(async () => 1);
        const first = calls.run({ key: "a", load });

        expect(calls.run({ key: "a", load })).toBe(first);
        expect(calls.has("a")).toBe(true);
        await first;
        expect(calls.has("a")).toBe(false);
        await calls.run({ key: "a", load });
        expect(load).toHaveBeenCalledTimes(2);
    });

    it("turns a throw into a rejection and forgets the call", async () => {
        const calls = createInFlight<number>();
        const failed = calls.run({
            key: "a",
            load: () => {
                throw new Error("no");
            },
        });

        await expect(failed).rejects.toThrow("no");
        expect(calls.has("a")).toBe(false);
    });

    it("does not keep the result of a dropped call", async () => {
        const calls = createInFlight<number>();
        const keep = vi.fn();
        const first = calls.run({ key: "a", load: () => 1, keep });
        calls.delete("a");
        const second = calls.run({ key: "a", load: () => 2, keep });

        expect(await first).toBe(1);
        expect(await second).toBe(2);
        expect(keep.mock.calls).toEqual([[2]]);
    });
});
