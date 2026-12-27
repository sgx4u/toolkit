import { describe, expect, it, vi } from "vitest";
import { memoizeAsync } from "./memoize-async.js";

describe("memoizeAsync", () => {
    it("loads once for calls together and caches the result", async () => {
        const run = vi.fn(async (id: string) => ({ id }));
        const getUser = memoizeAsync({ run });
        const [first, second] = await Promise.all([getUser("1"), getUser("1")]);
        const third = await getUser("1");

        expect(second).toBe(first);
        expect(third).toBe(first);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("does not cache a rejection", async () => {
        const run = vi
            .fn<() => Promise<number>>()
            .mockRejectedValueOnce(new Error("down"))
            .mockResolvedValue(2);
        const load = memoizeAsync({ run });
        const both = await Promise.allSettled([load(), load()]);

        expect(both.map(({ status }) => status)).toEqual([
            "rejected",
            "rejected",
        ]);
        expect(await load()).toBe(2);
        expect(run).toHaveBeenCalledTimes(2);
    });

    it("rejects when the function or getKey throws", async () => {
        const failing = memoizeAsync({
            run: () => {
                throw new Error("sync");
            },
        });
        const badKey = memoizeAsync({
            run: (input: number) => input,
            getKey: () => {
                throw new Error("key");
            },
        });

        await expect(failing()).rejects.toThrow("sync");
        await expect(badKey(1)).rejects.toThrow("key");
    });

    it("caches undefined", async () => {
        const run = vi.fn(async () => undefined);
        const load = memoizeAsync({ run });
        await load();
        await load();

        expect(run).toHaveBeenCalledTimes(1);
    });

    it("keys by getKey and expires", async () => {
        let time = 0;
        const run = vi.fn(async ({ id }: { id: number }) => id);
        const load = memoizeAsync({
            run,
            getKey: ({ id }) => id,
            timeToLive: 10,
            now: () => time,
        });
        await load({ id: 1 });
        await load({ id: 1 });
        expect(run).toHaveBeenCalledTimes(1);
        time = 10;
        await load({ id: 1 });

        expect(run).toHaveBeenCalledTimes(2);
    });

    it("forgets with delete and clear, a running load included", async () => {
        let count = 0;
        const load = memoizeAsync({ run: async () => ++count });
        const before = load();
        expect(load.delete()).toBe(true);
        const after = load();

        expect([await before, await after]).toEqual([1, 2]);
        expect(await load()).toBe(2);
        expect(load.delete()).toBe(true);
        expect(load.delete()).toBe(false);
        await load();
        load.clear();
        expect(await load()).toBe(4);
    });

    it("throws for a limit that cannot be right", () => {
        expect(() =>
            memoizeAsync({ run: async () => 1, maximumSize: 0 }),
        ).toThrow("memoizeAsync: maximumSize must be");
    });

    it("stores nothing from a load that clear overtook", async () => {
        let count = 0;
        const load = memoizeAsync({ run: async () => ++count });
        const before = load();
        load.clear();

        expect(await before).toBe(1);
        expect(await load()).toBe(2);
    });

    it("applies the weight limit of the cache and tells onEvict", async () => {
        const onEvict = vi.fn();
        const run = vi.fn(async (input: number) => input);
        const load = memoizeAsync({
            run,
            maximumWeight: 5,
            getWeight: ({ value }) => value,
            onEvict,
        });
        await load(3);
        await load(4);

        expect(onEvict.mock.calls).toEqual([
            [{ key: 3, value: 3, reason: "size" }],
        ]);
        await load(3);
        expect(run).toHaveBeenCalledTimes(3);
    });

    it("counts the time to live from when the result arrives", async () => {
        let time = 0;
        const run = vi.fn(async () => {
            time += 100;
            return time;
        });
        const load = memoizeAsync({ run, timeToLive: 10, now: () => time });
        await load();
        time += 9;

        expect(await load()).toBe(100);
        expect(run).toHaveBeenCalledTimes(1);
    });

    it("asks a timeToLive function how long each result lasts", async () => {
        let time = 0;
        const run = vi.fn(async (input: number) => input * 10);
        const timeToLive = vi.fn(({ value }: { value: number }) => value);
        const load = memoizeAsync({ run, timeToLive, now: () => time });
        await Promise.all([load(1), load(1), load(2)]);
        time = 10;
        await load(1);
        await load(2);

        expect(run.mock.calls).toEqual([[1], [2], [1]]);
        expect(timeToLive).toHaveBeenNthCalledWith(1, { input: 1, value: 10 });
        expect(timeToLive).toHaveBeenCalledTimes(3);
    });

    it("returns a result that lasts 0 and does not cache it", async () => {
        let count = 0;
        const load = memoizeAsync({
            run: async () => ++count,
            timeToLive: () => 0,
        });

        expect(await load()).toBe(1);
        expect(await load()).toBe(2);
    });

    it("rejects when timeToLive returns NaN or throws, and tries again", async () => {
        const timeToLive = vi
            .fn<() => number>()
            .mockReturnValueOnce(Number.NaN)
            .mockImplementationOnce(() => {
                throw new Error("no expiry");
            })
            .mockReturnValue(10);
        const load = memoizeAsync({ run: async () => 1, timeToLive });

        await expect(load()).rejects.toThrow(
            "memoizeAsync: timeToLive must be",
        );
        await expect(load()).rejects.toThrow("no expiry");
        expect(await load()).toBe(1);
    });

    it("does not ask for the lifetime of a result nobody keeps", async () => {
        const timeToLive = vi.fn(() => 10);
        const load = memoizeAsync({ run: async () => 1, timeToLive });
        const running = load();
        load.clear();
        await running;

        expect(timeToLive).not.toHaveBeenCalled();
    });
});
