import { describe, expect, it } from "vitest";
import { createCache } from "./create-cache.js";
import type {
    CreateCacheArgumentsType,
    EvictionType,
} from "./create-cache.type.js";

function createWatched(
    options: CreateCacheArgumentsType<string, number | undefined> = {},
) {
    let time = 0;
    const evictions: EvictionType<string, number | undefined>[] = [];
    const cache = createCache<string, number | undefined>({
        now: () => time,
        onEvict: (eviction) => evictions.push(eviction),
        ...options,
    });

    return {
        cache,
        evictions,
        wait: (duration: number) => {
            time += duration;
        },
    };
}

describe("createCache", () => {
    it("tells a stored undefined from a miss", () => {
        const { cache } = createWatched();
        cache.set({ key: "a", value: undefined });

        expect(cache.get("a")).toBeUndefined();
        expect(cache.has("a")).toBe(true);
        expect(cache.has("b")).toBe(false);
    });

    it("evicts the entry used longest ago", () => {
        const { cache, evictions } = createWatched({ maximumSize: 2 });
        cache.set({ key: "a", value: 1 });
        cache.set({ key: "b", value: 2 });
        cache.get("a");
        cache.has("b");
        cache.set({ key: "c", value: 3 });

        expect(cache.size).toBe(2);
        expect(evictions).toEqual([{ key: "b", value: 2, reason: "size" }]);
    });

    it("expires a value after its time, however often it is read", () => {
        const { cache, evictions, wait } = createWatched({ timeToLive: 10 });
        cache.set({ key: "a", value: 1 });
        wait(9);
        expect(cache.get("a")).toBe(1);
        wait(1);

        expect(cache.get("a")).toBeUndefined();
        expect(cache.size).toBe(0);
        expect(evictions).toEqual([{ key: "a", value: 1, reason: "expired" }]);
    });

    it("takes a time to live for one entry", () => {
        const { cache, wait } = createWatched({ timeToLive: 10 });
        cache.set({ key: "a", value: 1, timeToLive: 100 });
        cache.set({ key: "b", value: 2 });
        wait(50);

        expect(cache.get("a")).toBe(1);
        expect(cache.has("b")).toBe(false);
    });

    it("does not keep a value that has expired already", () => {
        const { cache, evictions } = createWatched();
        cache.set({ key: "b", value: 0 });
        cache.set({ key: "a", value: 1 });
        cache.set({ key: "a", value: 2, timeToLive: 0 });

        expect(cache.size).toBe(1);
        expect(cache.has("a")).toBe(false);
        expect(evictions.map(({ reason }) => reason)).toEqual([
            "replaced",
            "expired",
        ]);
    });

    it("reports a replaced value, but not the same value set again", () => {
        const { cache, evictions } = createWatched();
        cache.set({ key: "a", value: 1 });
        cache.set({ key: "a", value: 1 });
        cache.set({ key: "a", value: 2 });

        expect(evictions).toEqual([{ key: "a", value: 1, reason: "replaced" }]);
    });

    it("reports delete and clear", () => {
        const { cache, evictions } = createWatched();
        cache.set({ key: "a", value: 1 });
        cache.set({ key: "b", value: 2 });

        expect(cache.delete("a")).toBe(true);
        expect(cache.delete("a")).toBe(false);
        cache.clear();
        cache.set({ key: "c", value: 3 });

        expect(cache.size).toBe(1);
        expect(evictions.map(({ key, reason }) => [key, reason])).toEqual([
            ["a", "deleted"],
            ["b", "deleted"],
        ]);
    });

    it("removes expired entries on a write and on purgeExpired", () => {
        const { cache, evictions, wait } = createWatched({ timeToLive: 10 });
        cache.set({ key: "a", value: 1 });
        wait(10);
        cache.set({ key: "b", value: 2 });
        expect(cache.size).toBe(1);
        expect(evictions).toEqual([{ key: "a", value: 1, reason: "expired" }]);

        // An expired value has left, also when the same one is set again.
        wait(10);
        cache.set({ key: "b", value: 2 });
        expect(evictions).toHaveLength(2);

        cache.set({ key: "c", value: 3, timeToLive: 1 });
        wait(5);
        expect(cache.purgeExpired()).toBe(1);
        expect(cache.size).toBe(1);
    });

    it("keeps the weights within the limit", () => {
        const { cache, evictions } = createWatched({
            maximumWeight: 10,
            getWeight: ({ value }) => value ?? 0,
        });
        cache.set({ key: "a", value: 4 });
        cache.set({ key: "b", value: 6 });
        cache.set({ key: "c", value: 5 });
        expect([cache.has("a"), cache.has("b"), cache.has("c")]).toEqual([
            false,
            false,
            true,
        ]);

        cache.set({ key: "c", value: 11 });
        expect(cache.has("c")).toBe(false);
        expect(evictions.at(-1)).toEqual({
            key: "c",
            value: 11,
            reason: "size",
        });
    });

    it("throws for limits and weights that cannot be right", () => {
        expect(() => createCache({ maximumSize: 0 })).toThrow(
            "createCache: maximumSize must be a positive integer or Infinity, received 0",
        );
        expect(() => createCache({ timeToLive: Number.NaN })).toThrow(
            RangeError,
        );
        expect(() =>
            createCache({ maximumWeight: 0, getWeight: () => 1 }),
        ).toThrow(RangeError);
        expect(() => createCache({ maximumWeight: 5 })).toThrow(
            "createCache: getWeight must be given with maximumWeight",
        );
        for (const weight of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
            const cache = createCache({
                maximumWeight: 5,
                getWeight: () => weight,
            });
            expect(() => cache.set({ key: "a", value: 1 })).toThrow(
                "createCache: weight must be a finite number of 0 or more",
            );
        }
        expect(() =>
            createCache().set({ key: "a", value: 1, timeToLive: Number.NaN }),
        ).toThrow(RangeError);
    });

    it("works without any argument", () => {
        const cache = createCache();
        cache.set({ key: "a", value: 1 });

        expect(cache.get("a")).toBe(1);
    });

    it("reports every value that left when onEvict throws", () => {
        const seen: string[] = [];
        let time = 0;
        const cache = createCache<string, number>({
            maximumWeight: 3,
            getWeight: ({ value }) => value,
            now: () => time,
            onEvict: ({ key }) => {
                seen.push(key);
                throw new Error(`no ${key}`);
            },
        });
        const fill = () => {
            for (const key of ["a", "b"]) cache.set({ key, value: 1 });
        };

        fill();
        expect(() => cache.set({ key: "c", value: 3 })).toThrow("no a");
        expect(seen.splice(0)).toEqual(["a", "b"]);
        expect(cache.size).toBe(1);

        expect(() => cache.delete("c")).toThrow("no c");
        fill();
        seen.length = 0;
        expect(() => cache.clear()).toThrow("no a");
        expect(seen.splice(0)).toEqual(["a", "b"]);

        fill();
        time = Number.POSITIVE_INFINITY;
        expect(() => cache.purgeExpired()).toThrow("no a");
        expect(seen).toEqual(["a", "b"]);
        expect(cache.size).toBe(0);
    });

    it("reports an expired entry as expired on clear and on set", () => {
        const { cache, evictions, wait } = createWatched({ timeToLive: 10 });
        cache.set({ key: "a", value: 1 });
        wait(10);
        cache.clear();
        cache.set({ key: "b", value: 2 });
        wait(10);
        cache.set({ key: "b", value: 3 });

        expect(evictions).toEqual([
            { key: "a", value: 1, reason: "expired" },
            { key: "b", value: 2, reason: "expired" },
        ]);
    });

    it("keeps fraction weights that add up to the limit", () => {
        const cache = createCache<string, number>({
            maximumWeight: 0.3,
            getWeight: ({ value }) => value,
        });
        // The sum of these is 0.30000000000000004.
        cache.set({ key: "a", value: 0.1 });
        cache.set({ key: "b", value: 0.2 });
        expect(cache.size).toBe(2);
        cache.set({ key: "c", value: 0.001 });

        expect(cache.entries().map(([key]) => key)).toEqual(["b", "c"]);
    });

    it("starts the total weight at 0 again once empty", () => {
        const cache = createCache<string, number>({
            maximumWeight: 0.3,
            getWeight: ({ value }) => value,
        });
        // Taking these weights away again leaves a tiny remainder.
        cache.set({ key: "a", value: 0.1 });
        cache.set({ key: "b", value: 0.2 });
        cache.delete("b");
        cache.set({ key: "c", value: 0.3 });
        cache.set({ key: "d", value: 0 });

        expect(cache.has("c")).toBe(true);
        expect(cache.size).toBe(2);
    });

    it("ignores a rejection of an async onEvict", async () => {
        const seen: string[] = [];
        const cache = createCache<string, number>({
            onEvict: async ({ key }) => {
                seen.push(key);
                throw new Error("close failed");
            },
        });
        cache.set({ key: "a", value: 1 });

        expect(cache.delete("a")).toBe(true);
        expect(seen).toEqual(["a"]);
        // Vitest fails the run on a rejection that nothing handles.
        await new Promise((resolve) => setTimeout(resolve, 0));
    });

    it("lists the entries that last, in the order of use", () => {
        const { cache, evictions, wait } = createWatched({ timeToLive: 10 });
        cache.set({ key: "old", value: 0 });
        wait(5);
        for (const [value, key] of ["a", "b", "c"].entries()) {
            cache.set({ key, value });
        }
        cache.get("a");
        wait(5);

        expect(cache.entries()).toEqual([
            ["b", 1],
            ["c", 2],
            ["a", 0],
        ]);
        expect(cache.size).toBe(4);
        expect(evictions).toEqual([]);
    });

    it("allows deleting while going through the entries", () => {
        const { cache } = createWatched({});
        for (const key of ["a1", "b", "a2"]) cache.set({ key, value: 1 });
        for (const [key] of cache.entries()) {
            if (key.startsWith("a")) cache.delete(key);
        }

        expect(cache.entries()).toEqual([["b", 1]]);
    });

    it("counts a set as a use", () => {
        const { cache } = createWatched({ maximumSize: 2 });
        cache.set({ key: "a", value: 1 });
        cache.set({ key: "b", value: 2 });
        cache.set({ key: "a", value: 1 });
        cache.set({ key: "c", value: 3 });

        expect(cache.entries()).toEqual([
            ["a", 1],
            ["c", 3],
        ]);
    });

    it("does not ask for weights without a weight limit", () => {
        const { cache } = createWatched({ getWeight: () => Number.NaN });
        cache.set({ key: "a", value: 1 });

        expect(cache.get("a")).toBe(1);
    });

    it("keeps the same entries as a plain list over many random steps", () => {
        let seed = 7;
        const random = (limit: number): number => {
            seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
            return Math.floor((seed / 2_147_483_648) * limit);
        };
        const { cache, wait } = createWatched({
            maximumSize: 4,
            timeToLive: 9,
        });
        let time = 0;
        let list: { key: string; value: number; expiresAt: number }[] = [];

        for (let step = 0; step < 3_000; step += 1) {
            const key = String(random(8));
            const action = random(4);
            const found = list.find(
                (entry) => entry.key === key && entry.expiresAt > time,
            );
            if (action === 0) {
                wait(1);
                time += 1;
            } else if (action === 1) {
                expect(cache.get(key)).toBe(found?.value);
                // A read also removes the entry when it has expired.
                list = list.filter((entry) => entry.key !== key);
                if (found) list.push(found);
            } else if (action === 2) {
                expect(cache.delete(key)).toBe(found !== undefined);
                list = list.filter((entry) => entry.key !== key);
            } else {
                cache.set({ key, value: step });
                list = list.filter((entry) => entry.key !== key);
                list.push({ key, value: step, expiresAt: time + 9 });
                // Expired entries go from the old end only, then the oldest.
                while (list.length > 4 || (list[0]?.expiresAt ?? 0) <= time) {
                    list.shift();
                }
            }

            expect(cache.entries()).toEqual(
                list
                    .filter((entry) => entry.expiresAt > time)
                    .map((entry) => [entry.key, entry.value]),
            );
        }
    });

    it("keeps the order and the limit after clear", () => {
        const { cache, evictions } = createWatched({ maximumSize: 2 });
        cache.set({ key: "a", value: 1 });
        cache.set({ key: "b", value: 2 });
        cache.clear();
        expect(cache.entries()).toEqual([]);
        evictions.length = 0;
        for (const [key, value] of Object.entries({ c: 3, d: 4, e: 5 })) {
            cache.set({ key, value });
        }

        expect(cache.entries()).toEqual([
            ["d", 4],
            ["e", 5],
        ]);
        expect(evictions).toEqual([{ key: "c", value: 3, reason: "size" }]);
    });

    it("evicts no more entries than the weight limit asks for", () => {
        const { cache } = createWatched({
            maximumWeight: 10,
            getWeight: ({ value }) => value ?? 0,
        });
        for (const [key, value] of Object.entries({ a: 4, b: 3, c: 3, d: 4 })) {
            cache.set({ key, value });
        }
        expect(cache.entries()).toEqual([
            ["b", 3],
            ["c", 3],
            ["d", 4],
        ]);
        cache.delete("c");
        cache.set({ key: "e", value: 3 });

        expect(cache.entries()).toEqual([
            ["b", 3],
            ["d", 4],
            ["e", 3],
        ]);
    });

    it("keeps a new entry that fits, whatever the rounding of the total", () => {
        const { cache } = createWatched({
            maximumWeight: 0.2,
            getWeight: ({ value }) => value ?? 0,
        });
        // 0.1 + 0.2 - 0.1 is a little more than 0.2.
        cache.set({ key: "a", value: 0.1 });
        cache.set({ key: "b", value: 0.2 });

        expect(cache.entries()).toEqual([["b", 0.2]]);
    });
});
