import { describe, expect, it } from "vitest";
import { hashString } from "./hash-string.js";

describe("hashString", () => {
    it("matches the published cyrb53 outputs", () => {
        expect(hashString("a")).toBe(7929297801672961);
        expect(hashString("b")).toBe(8684336938537663);
        expect(hashString("revenge")).toBe(4051478007546757);
        expect(hashString("revenue")).toBe(8309097637345594);
        expect(hashString({ text: "revenue", seed: 1 })).toBe(8697026808958300);
        expect(hashString({ text: "revenue", seed: 2 })).toBe(2021074995066978);
        expect(hashString({ text: "revenue", seed: 3 })).toBe(4747903550515895);
    });

    it("changes when one character changes and spreads over buckets", () => {
        expect(hashString("hello")).not.toBe(hashString("hellp"));
        const buckets = Array.from({ length: 100 }, () => 0);
        for (let index = 0; index < 2000; index += 1) {
            const bucket = hashString(`key-${String(index)}`) % 100;
            buckets[bucket] = (buckets[bucket] ?? 0) + 1;
        }
        expect(Math.min(...buckets)).toBeGreaterThan(5);
        expect(Math.max(...buckets)).toBeLessThan(50);
    });
});
