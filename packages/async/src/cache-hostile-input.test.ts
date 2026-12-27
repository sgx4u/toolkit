import { describe, expect, it } from "vitest";
import { createCache, createStorageCache } from "./index.js";

/**
 * The stored text is the only text the package reads from outside. A large or
 * damaged one must be a miss, and many entries must not slow a cache down.
 */
const timeLimitMs = 2000;

describe("hostile input", () => {
    it.each([
        "[".repeat(1_000_000),
        "{".repeat(1_000_000),
        `"${"x".repeat(1_000_000)}`,
        `{"expiresAt":"${"9".repeat(1_000_000)}"}`,
    ])("reads damaged text %# as a miss in time", async (text) => {
        const cache = createStorageCache({
            storage: {
                getItem: () => text,
                setItem: () => undefined,
                removeItem: () => undefined,
            },
        });
        const start = performance.now();

        expect(await cache.get("a")).toBeUndefined();
        expect(performance.now() - start).toBeLessThan(timeLimitMs);
    });

    it("evicts from a large cache in time", () => {
        const cache = createCache<number, number>({ maximumSize: 100_000 });
        const start = performance.now();
        for (let key = 0; key < 300_000; key += 1) {
            cache.set({ key, value: key });
        }

        expect(cache.size).toBe(100_000);
        expect(performance.now() - start).toBeLessThan(timeLimitMs);
    });
});
