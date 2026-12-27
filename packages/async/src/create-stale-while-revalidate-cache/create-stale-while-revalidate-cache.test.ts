import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { createStaleWhileRevalidateCache } from "./create-stale-while-revalidate-cache.js";
import type { CreateStaleWhileRevalidateCacheArgumentsType } from "./create-stale-while-revalidate-cache.type.js";

function createCounted(
    options: Partial<
        CreateStaleWhileRevalidateCacheArgumentsType<string, number>
    > = {},
) {
    let time = 0;
    let count = 0;
    const load = vi.fn(async (_input: string) => ++count);
    const cache = createStaleWhileRevalidateCache({
        load,
        timeToLive: 10,
        now: () => time,
        ...options,
    });

    return {
        cache,
        load,
        wait: (duration: number) => {
            time += duration;
        },
    };
}

/** Lets a background load finish. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createStaleWhileRevalidateCache", () => {
    it("returns a fresh value, then a stale one while it reloads", async () => {
        const { cache, load, wait } = createCounted();
        expect(await Promise.all([cache.get("a"), cache.get("a")])).toEqual([
            1, 1,
        ]);
        wait(9);
        expect(await cache.get("a")).toBe(1);
        expect(load).toHaveBeenCalledTimes(1);
        wait(1);

        expect(await Promise.all([cache.get("a"), cache.get("a")])).toEqual([
            1, 1,
        ]);
        await settle();
        expect(await cache.get("a")).toBe(2);
        expect(load).toHaveBeenCalledTimes(2);
    });

    it("waits for a load past the oldest stale age", async () => {
        const { cache, wait } = createCounted({ maximumStaleTime: 5 });
        await cache.get("a");
        wait(15);

        expect(await cache.get("a")).toBe(2);
    });

    it("keeps the stale value and reports a failed reload once", async () => {
        const error = new Error("down");
        const onError = vi.fn();
        const load = vi
            .fn<(input: string) => Promise<number>>()
            .mockResolvedValueOnce(1)
            .mockRejectedValue(error);
        const { cache, wait } = createCounted({ load, onError });
        await cache.get("a");
        wait(10);
        await Promise.all([cache.get("a"), cache.get("a")]);
        await settle();

        expect(onError.mock.calls).toEqual([[{ input: "a", error }]]);
        expect(await cache.get("a")).toBe(1);
        expect(load).toHaveBeenCalledTimes(3);
    });

    it("rejects when there is no value to fall back on", async () => {
        const onError = vi.fn();
        const { cache } = createCounted({
            load: () => Promise.reject(new Error("down")),
            onError,
        });

        await expect(cache.get("a")).rejects.toThrow("down");
        expect(onError).not.toHaveBeenCalled();
    });

    it("primes, invalidates and clears, over a running load", async () => {
        const { cache } = createCounted();
        const running = cache.get("a");
        cache.prime({ input: "a", value: 50 });

        expect(await running).toBe(1);
        expect(await cache.get("a")).toBe(50);
        cache.invalidate("a");
        expect(await cache.get("a")).toBe(2);
        cache.clear();
        expect(await cache.get("a")).toBe(3);
    });

    it("keys by getKey and limits its size", async () => {
        const load = vi.fn(async ({ id }: { id: number }) => id);
        const cache = createStaleWhileRevalidateCache({
            load,
            timeToLive: 100,
            getKey: ({ id }) => id,
            maximumSize: 1,
        });
        await cache.get({ id: 1 });
        await cache.get({ id: 1 });
        expect(load).toHaveBeenCalledTimes(1);
        await cache.get({ id: 2 });
        await cache.get({ id: 1 });

        expect(load).toHaveBeenCalledTimes(3);
    });

    it("throws for times that cannot be right", () => {
        const load = () => 1;
        expect(() =>
            createStaleWhileRevalidateCache({ load, timeToLive: -1 }),
        ).toThrow(
            "createStaleWhileRevalidateCache: timeToLive must be 0 or more, received -1",
        );
        expect(() =>
            createStaleWhileRevalidateCache({
                load,
                timeToLive: 1,
                maximumStaleTime: Number.NaN,
            }),
        ).toThrow(RangeError);
    });

    it("stores nothing from a load that invalidate or clear overtook", async () => {
        for (const forget of ["invalidate", "clear"] as const) {
            const { cache, load } = createCounted();
            const before = cache.get("a");
            if (forget === "clear") cache.clear();
            else cache.invalidate("a");

            expect(await before).toBe(1);
            expect(await cache.get("a")).toBe(2);
            expect(load).toHaveBeenCalledTimes(2);
        }
    });

    it("needs no input when load takes none", async () => {
        const cache = createStaleWhileRevalidateCache({
            load: async () => "config",
            timeToLive: 10,
        });
        expectTypeOf(cache.get).returns.toEqualTypeOf<Promise<string>>();

        expect(await cache.get()).toBe("config");
        cache.invalidate();
        expect(await cache.get()).toBe("config");
    });

    it("counts the fresh time from when the result arrives", async () => {
        let time = 0;
        const load = vi.fn(async () => {
            time += 100;
            return time;
        });
        const cache = createStaleWhileRevalidateCache({
            load,
            timeToLive: 10,
            now: () => time,
        });
        await cache.get();
        time += 9;

        expect(await cache.get()).toBe(100);
        expect(load).toHaveBeenCalledTimes(1);
    });

    it("reloads on every get when a value is stale at once", async () => {
        const { cache } = createCounted({ timeToLive: 0 });

        expect(await cache.get("a")).toBe(1);
        expect(await cache.get("a")).toBe(1);
        await settle();
        expect(await cache.get("a")).toBe(2);
    });

    it("throws for a maximumSize of 0", () => {
        expect(() => createCounted({ maximumSize: 0 })).toThrow(
            new RangeError(
                "createStaleWhileRevalidateCache: maximumSize must be a positive integer or Infinity, received 0",
            ),
        );
    });
});
