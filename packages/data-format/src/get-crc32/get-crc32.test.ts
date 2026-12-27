import { describe, expect, it } from "vitest";
import { getCrc32 } from "./get-crc32.js";

describe("getCrc32", () => {
    it("matches the published check value", () => {
        expect(getCrc32(new TextEncoder().encode("123456789"))).toBe(
            0xcbf43926,
        );
        expect(getCrc32(new Uint8Array())).toBe(0);
    });
});
