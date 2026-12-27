import { afterEach, describe, expect, it, vi } from "vitest";
import { createObjectId } from "./create-object-id.js";

const zeros = (byteLength: number): Uint8Array => new Uint8Array(byteLength);

/** Loads the module anew, its process value and counter all `byte`. */
async function loadWithState(byte: number): Promise<typeof createObjectId> {
    vi.resetModules();
    vi.spyOn(globalThis.crypto, "getRandomValues").mockImplementationOnce(
        (array) => {
            (array as Uint8Array).fill(byte);

            return array;
        },
    );

    return (await import("./create-object-id.js")).createObjectId;
}

describe("createObjectId", () => {
    afterEach(() => vi.restoreAllMocks());

    it("writes the seconds, then the bytes of the source", () => {
        expect(
            createObjectId({ now: () => 1645557742999, random: zeros }),
        ).toBe("621537ee0000000000000000");
    });

    it("writes the last second the 4 bytes hold", () => {
        expect(
            createObjectId({ now: () => 2 ** 32 * 1000 - 1, random: zeros }),
        ).toBe("ffffffff0000000000000000");
    });

    it("has no counter when it is given a source", () => {
        const options = { now: () => 0, random: zeros };

        expect(createObjectId(options)).toBe(createObjectId(options));
    });

    it("counts up, keeping the value of the process", async () => {
        const createId = await loadWithState(1);
        const ids = Array.from({ length: 600 }, () =>
            createId({ now: () => 0 }),
        );

        expect(ids[0]).toBe("000000000101010101010101");
        // 0x010101 + 599, past two carries of the last byte.
        expect(ids[599]).toBe("000000000101010101010358");
        expect([...ids].sort()).toEqual(ids);
    });

    it("draws the value of the process from the secure source", () => {
        expect(createObjectId()).toMatch(/^[0-9a-f]{24}$/);
        expect(createObjectId()).not.toBe(createObjectId());
    });

    it("starts the counter again without touching the process value", async () => {
        const createId = await loadWithState(255);

        expect(createId({ now: () => 0 })).toBe("00000000ffffffffffffffff");
        expect(createId({ now: () => 0 })).toBe("00000000ffffffffff000000");
    });

    it.each([-1, Number.NaN, 2 ** 32 * 1000])("refuses the time %s", (time) => {
        expect(() => createObjectId({ now: () => time })).toThrow(RangeError);
    });
});
