import { describe, expect, it, vi } from "vitest";
import { raceWithSignal } from "./race-with-signal.js";

describe("raceWithSignal", () => {
    it("settles as the promise does", async () => {
        const { signal } = new AbortController();

        await expect(
            raceWithSignal({ promise: Promise.resolve(1), signal }),
        ).resolves.toBe(1);
        await expect(
            raceWithSignal({ promise: Promise.reject(new Error("x")), signal }),
        ).rejects.toThrow("x");
    });

    it("rejects with the reason as soon as the signal aborts", async () => {
        const controller = new AbortController();
        const result = raceWithSignal({
            promise: new Promise(() => undefined),
            signal: controller.signal,
        });
        controller.abort("stop");

        await expect(result).rejects.toBe("stop");
    });

    it("rejects for a signal that has aborted, and ignores a late failure", async () => {
        await expect(
            raceWithSignal({
                promise: Promise.reject(new Error("late")),
                signal: AbortSignal.abort("early"),
            }),
        ).rejects.toBe("early");
    });

    it("removes its listener", async () => {
        const { signal } = new AbortController();
        const remove = vi.spyOn(signal, "removeEventListener");
        await raceWithSignal({ promise: Promise.resolve(), signal });

        expect(remove).toHaveBeenCalledOnce();
    });
});
