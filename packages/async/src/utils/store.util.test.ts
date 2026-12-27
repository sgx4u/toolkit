import { describe, expect, it } from "vitest";
import { createStore } from "./store.util.js";

describe("createStore", () => {
    it("names the given function in an error", () => {
        expect(() => createStore("memoizeAsync", { maximumSize: 0 })).toThrow(
            "memoizeAsync: maximumSize must be",
        );
    });

    it("keeps its order through many reads and writes", () => {
        const store = createStore<number, number>("createCache", {
            maximumSize: 100,
        });
        for (let key = 0; key < 100_000; key += 1) {
            store.set({ key, value: key });
            store.get(key - 50);
        }

        expect(store.size).toBe(100);
        expect(store.has(99_999)).toBe(true);
    });
});
