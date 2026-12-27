import { describe, expect, it } from "vitest";
import { countBytes } from "./count-bytes.js";

describe("countBytes", () => {
    it("counts UTF-8 bytes", () => {
        expect(countBytes("")).toBe(0);
        expect(countBytes("a")).toBe(1);
        expect(countBytes("é")).toBe(2);
        expect(countBytes("😀")).toBe(4);
        expect(countBytes("👨‍👩‍👧")).toBe(18);
        expect(countBytes("e\u0301")).toBe(3);
        expect(countBytes("مرحبا")).toBe(10);
        expect(countBytes("你好")).toBe(6);
        expect(countBytes("a\r\nb")).toBe(4);
        expect(countBytes("\uD800")).toBe(3);
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(countBytes(text)).toBe(100_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
