import { describe, expect, it } from "vitest";
import { createUlid } from "./create-ulid.js";

const zeros = (byteLength: number): Uint8Array => new Uint8Array(byteLength);

describe("createUlid", () => {
    it("writes the time of the ULID specification example", () => {
        expect(createUlid({ now: () => 1469918176385, random: zeros })).toBe(
            "01ARYZ6S410000000000000000",
        );
    });

    it("writes the smallest and the largest ULID", () => {
        expect(createUlid({ now: () => 0, random: zeros })).toBe(
            "0".repeat(26),
        );
        expect(
            createUlid({
                now: () => 2 ** 48 - 1,
                random: (byteLength) => new Uint8Array(byteLength).fill(255),
            }),
        ).toBe("7ZZZZZZZZZZZZZZZZZZZZZZZZZ");
    });

    it("gives different ids", () => {
        expect(createUlid()).toMatch(/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
        expect(createUlid()).not.toBe(createUlid());
    });

    it.each([-1, Number.NaN, 2 ** 48])("refuses the time %s", (time) => {
        expect(() => createUlid({ now: () => time })).toThrow(RangeError);
    });
});
