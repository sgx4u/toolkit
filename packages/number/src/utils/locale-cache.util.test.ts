import { describe, expect, it } from "vitest";
import { readCached } from "./locale-cache.util.js";

describe("readCached", () => {
    it("reads a key once", () => {
        const cache = new Map<string, number>();
        let reads = 0;
        const read = (): number => (reads += 1);

        expect(readCached(cache, "en", read)).toBe(1);
        expect(readCached(cache, "en", read)).toBe(1);
        expect(readCached(cache, "de", read)).toBe(2);
    });

    it("never holds more than 100 keys", () => {
        const cache = new Map<string, string>();
        for (let index = 0; index < 250; index += 1) {
            const key = `locale-${index}`;
            expect(readCached(cache, key, () => key)).toBe(key);
            expect(cache.size).toBeLessThanOrEqual(100);
        }
    });

    it("keeps nothing when the read throws", () => {
        const cache = new Map<string, string>();
        expect(() =>
            readCached(cache, "en_US", () => {
                throw new RangeError("bad tag");
            }),
        ).toThrow("bad tag");
        expect(cache.size).toBe(0);
    });
});
