import { describe, expect, it, vi } from "vitest";
import { createExpiringValue } from "./create-expiring-value.js";

function createClock() {
    let time = 0;
    return {
        now: () => time,
        wait: (duration: number) => {
            time += duration;
        },
    };
}

describe("createExpiringValue", () => {
    it("loads once, then renews shortly before the end", async () => {
        const clock = createClock();
        let count = 0;
        const load = vi.fn(async () => ({ count: ++count, lasts: 100 }));
        const value = createExpiringValue({
            load,
            timeToLive: ({ lasts }) => lasts,
            renewBefore: 10,
            now: clock.now,
        });
        const [first, second] = await Promise.all([value.get(), value.get()]);
        expect(second).toBe(first);
        clock.wait(89);
        expect((await value.get()).count).toBe(1);
        clock.wait(1);

        expect((await value.get()).count).toBe(2);
        expect(load).toHaveBeenCalledTimes(2);
    });

    it("answers with the old value while it lasts and the renewal fails", async () => {
        const clock = createClock();
        const error = new Error("down");
        const onError = vi.fn();
        const load = vi
            .fn<() => Promise<string>>()
            .mockResolvedValueOnce("a")
            .mockRejectedValue(error);
        const value = createExpiringValue({
            load,
            timeToLive: 100,
            renewBefore: 10,
            onError,
            now: clock.now,
        });
        await value.get();
        clock.wait(95);

        expect(await Promise.all([value.get(), value.get()])).toEqual([
            "a",
            "a",
        ]);
        expect(onError.mock.calls).toEqual([[{ error }]]);
        clock.wait(5);
        await expect(value.get()).rejects.toBe(error);
        expect(onError).toHaveBeenCalledTimes(1);
    });

    it("rejects a first load that fails and tries again", async () => {
        const load = vi
            .fn<() => Promise<string>>()
            .mockRejectedValueOnce(new Error("down"))
            .mockResolvedValue("a");
        const value = createExpiringValue({ load, timeToLive: 100 });

        await expect(value.get()).rejects.toThrow("down");
        expect(await value.get()).toBe("a");
    });

    it("loads again after clear and drops a running load", async () => {
        let count = 0;
        const value = createExpiringValue({
            load: async () => ++count,
            timeToLive: 100,
        });
        const before = value.get();
        value.clear();
        const after = value.get();

        expect([await before, await after]).toEqual([1, 2]);
        expect(await value.get()).toBe(2);
    });

    it("does not use an expired load again", async () => {
        let count = 0;
        const value = createExpiringValue({
            load: () => ++count,
            timeToLive: () => -1,
        });

        expect([await value.get(), await value.get()]).toEqual([1, 2]);
    });

    it("throws for times that cannot be right", async () => {
        const load = () => 1;
        expect(() => createExpiringValue({ load, timeToLive: 0 })).toThrow(
            "createExpiringValue: timeToLive must be above 0, received 0",
        );
        expect(() =>
            createExpiringValue({ load, timeToLive: 10, renewBefore: -1 }),
        ).toThrow(RangeError);
        expect(() =>
            createExpiringValue({ load, timeToLive: 10, renewBefore: 10 }),
        ).toThrow("createExpiringValue: renewBefore must be below timeToLive");
        const value = createExpiringValue({
            load,
            timeToLive: () => Number.NaN,
        });
        await expect(value.get()).rejects.toThrow(RangeError);
    });

    it("does not report a renewal that clear dropped", async () => {
        const clock = createClock();
        const error = new Error("down");
        const onError = vi.fn();
        let fail = () => {};
        const load = vi
            .fn<() => Promise<string>>()
            .mockResolvedValueOnce("a")
            .mockImplementationOnce(
                () =>
                    new Promise((_resolve, reject) => {
                        fail = () => reject(error);
                    }),
            )
            .mockResolvedValue("b");
        const value = createExpiringValue({
            load,
            timeToLive: 100,
            renewBefore: 10,
            onError,
            now: clock.now,
        });
        await value.get();
        clock.wait(95);
        const dropped = value.get();
        value.clear();
        expect(await value.get()).toBe("b");
        fail();

        await expect(dropped).rejects.toBe(error);
        expect(onError).not.toHaveBeenCalled();
    });

    it("counts the lifetime from when the load started", async () => {
        const clock = createClock();
        const load = vi.fn(async () => {
            clock.wait(6);
            return "a";
        });
        const value = createExpiringValue({
            load,
            timeToLive: 10,
            now: clock.now,
        });
        await value.get();
        clock.wait(4);
        await value.get();

        expect(load).toHaveBeenCalledTimes(2);
    });

    it("loads on every get when the lifetime is within renewBefore", async () => {
        const clock = createClock();
        let count = 0;
        const value = createExpiringValue({
            load: async () => ++count,
            timeToLive: () => 10,
            renewBefore: 10,
            now: clock.now,
        });

        expect(await value.get()).toBe(1);
        expect(await value.get()).toBe(2);
    });

    it("forgets a value that still lasts on clear", async () => {
        let count = 0;
        const value = createExpiringValue({
            load: () => ++count,
            timeToLive: 100,
            now: () => 0,
        });
        expect(await value.get()).toBe(1);
        value.clear();

        expect(await value.get()).toBe(2);
    });
});
