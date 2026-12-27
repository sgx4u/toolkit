import { describe, expect, it } from "vitest";
import { createUuidV7 } from "./create-uuid-v7.js";

describe("createUuidV7", () => {
    it("gives the RFC 9562 example", () => {
        const bytes = [
            0x0c, 0xc3, 0x18, 0xc4, 0xdc, 0x0c, 0x0c, 0x07, 0x39, 0x8f,
        ];

        expect(
            createUuidV7({
                now: () => 0x017f22e279b0,
                random: () => new Uint8Array(bytes),
            }),
        ).toBe("017f22e2-79b0-7cc3-98c4-dc0c0c07398f");
    });

    it("reads the clock and random source by default", () => {
        const first = createUuidV7();

        expect(first).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
        expect(createUuidV7()).not.toBe(first);
    });

    it("sorts by time", () => {
        const older = createUuidV7({ now: () => 1000 });

        expect(older < createUuidV7({ now: () => 1001 })).toBe(true);
    });

    it("gives the lowest id of a time with zero random bytes", () => {
        const now = (): number => 1000;
        const lowest = createUuidV7({
            now,
            random: (byteLength) => new Uint8Array(byteLength),
        });
        const previous = createUuidV7({
            now: () => 999,
            random: (byteLength) => new Uint8Array(byteLength).fill(255),
        });

        expect(lowest).toBe("00000000-03e8-7000-8000-000000000000");
        expect(previous < lowest).toBe(true);
        expect(createUuidV7({ now }) >= lowest).toBe(true);
    });

    it.each([-1, Number.NaN, 2 ** 48])("refuses the time %s", (time) => {
        expect(() => createUuidV7({ now: () => time })).toThrow(RangeError);
    });

    it("refuses a random source that returns too few bytes", () => {
        expect(() => createUuidV7({ random: () => new Uint8Array(1) })).toThrow(
            "createUuidV7: random must be a function that returns 10 bytes, received 1",
        );
    });
});
