import { describe, expect, it } from "vitest";
import { createUuidV7Factory } from "./create-uuid-v7-factory.js";

describe("createUuidV7Factory", () => {
    it("increases within one millisecond", () => {
        const createId = createUuidV7Factory({ now: () => 5000 });
        const ids = Array.from({ length: 1000 }, () => createId());

        expect([...ids].sort()).toEqual(ids);
        expect(new Set(ids).size).toBe(1000);
        for (const id of ids) {
            expect(id).toMatch(/^00000000-1388-7[0-9a-f]{3}-[89ab]/);
        }
    });

    it("keeps the order when the clock steps back", () => {
        let time = 2000;
        const createId = createUuidV7Factory({ now: () => time });
        const first = createId();
        time = 1000;
        const second = createId();

        expect(second > first).toBe(true);
        expect(second.slice(0, 13)).toBe(first.slice(0, 13));
    });

    it("moves the time ahead when the bits are full", () => {
        const createId = createUuidV7Factory({
            now: () => 1,
            random: (byteLength) => new Uint8Array(byteLength).fill(255),
        });

        expect(createId()).toBe("00000000-0001-7fff-bfff-ffffffffffff");
        expect(createId()).toBe("00000000-0002-7fff-bfff-ffffffffffff");
    });

    it("moves the time ahead at the first number past the bits", () => {
        const createId = createUuidV7Factory({
            now: () => 0,
            // The step after the largest number is the smallest one, 1.
            random: (byteLength) =>
                new Uint8Array(byteLength).fill(byteLength === 10 ? 255 : 0),
        });

        expect(createId()).toBe("00000000-0000-7fff-bfff-ffffffffffff");
        expect(createId()).toBe("00000000-0001-7fff-bfff-ffffffffffff");
    });

    it.each([-1, Number.NaN, 2 ** 48])("refuses the time %s", (time) => {
        const createId = createUuidV7Factory({ now: () => time });

        expect(createId).toThrow(RangeError);
    });

    it("draws the whole random part after a call whose source failed", () => {
        let isBroken = true;
        const createId = createUuidV7Factory({
            now: () => 1000,
            random: (byteLength) => {
                if (isBroken) throw new Error("no random bytes");

                return new Uint8Array(byteLength).fill(255);
            },
        });

        expect(createId).toThrow("no random bytes");
        isBroken = false;
        expect(createId()).toBe("00000000-03e8-7fff-bfff-ffffffffffff");
    });

    it("works without options", () => {
        const createId = createUuidV7Factory();

        expect(createId() < createId()).toBe(true);
    });

    it("adds a random step, so the next id cannot be guessed", () => {
        const createId = createUuidV7Factory({
            now: () => 1,
            random: (byteLength) => new Uint8Array(byteLength).fill(1),
        });
        const [first, second] = [createId(), createId()].map((id) =>
            BigInt(`0x${id.slice(24)}`),
        ) as [bigint, bigint];
        expect(second - first).toBe(1n + 0x01010101n);
    });
});
