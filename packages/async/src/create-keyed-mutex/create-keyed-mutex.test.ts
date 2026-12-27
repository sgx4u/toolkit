import { describe, expect, it, vi } from "vitest";
import { createKeyedMutex } from "./create-keyed-mutex.js";
import { sleep } from "../sleep/sleep.js";

describe("createKeyedMutex", () => {
    it("runs one key in order and different keys side by side", async () => {
        const mutex = createKeyedMutex();
        const events: string[] = [];
        const work = (key: string, id: string): Promise<void> =>
            mutex.runExclusive({
                key,
                run: async () => {
                    events.push(`start ${id}`);
                    await sleep(5);
                    events.push(`end ${id}`);
                },
            });

        await Promise.all([work("a", "a1"), work("a", "a2"), work("b", "b1")]);

        expect(events.slice(0, 2)).toEqual(["start a1", "start b1"]);
        expect(events.indexOf("start a2")).toBeGreaterThan(
            events.indexOf("end a1"),
        );
    });

    it("reports only a key in use as locked", async () => {
        const mutex = createKeyedMutex();
        const running = mutex.runExclusive({ key: "a", run: () => sleep(1) });

        expect(mutex.isLocked("b")).toBe(false);
        await Promise.resolve();
        expect(mutex.isLocked("a")).toBe(true);
        await running;
        expect(mutex.isLocked("a")).toBe(false);
    });

    it("unlocks after a failure and after an abort", async () => {
        const mutex = createKeyedMutex();
        const failing = mutex.runExclusive({
            key: "a",
            run: async () => {
                await sleep(1);
                throw new Error("bad");
            },
        });
        const aborted = mutex.runExclusive({
            key: "a",
            run: () => 1,
            signal: AbortSignal.abort("left"),
        });

        await expect(aborted).rejects.toBe("left");
        await expect(failing).rejects.toThrow("bad");
        await expect(
            mutex.runExclusive({ key: "a", run: () => "free" }),
        ).resolves.toBe("free");
        expect(mutex.isLocked("a")).toBe(false);
    });

    it("keeps a key locked for a new caller while an earlier one still waits", async () => {
        const mutex = createKeyedMutex();
        const events: string[] = [];
        const work = (id: string): Promise<void> =>
            mutex.runExclusive({
                key: "a",
                run: async () => {
                    events.push(`start ${id}`);
                    await sleep(5);
                    events.push(`end ${id}`);
                },
            });
        const first = work("1");
        const second = work("2");
        await first;
        await Promise.all([second, work("3")]);

        expect(events).toEqual([
            "start 1",
            "end 1",
            "start 2",
            "end 2",
            "start 3",
            "end 3",
        ]);
    });

    it("forgets a key after the last work for it", async () => {
        const forget = vi.spyOn(Map.prototype, "delete");
        const mutex = createKeyedMutex();
        const first = mutex.runExclusive({ key: "a", run: () => sleep(1) });
        const second = mutex.runExclusive({ key: "a", run: () => sleep(1) });
        await first;
        expect(forget).not.toHaveBeenCalledWith("a");
        await second;

        expect(forget).toHaveBeenCalledWith("a");
        forget.mockRestore();
    });
});
