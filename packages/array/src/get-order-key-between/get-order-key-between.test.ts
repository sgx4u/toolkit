import { describe, expect, it } from "vitest";
import { getOrderKeyBetween } from "./get-order-key-between.js";

const keyPattern = /^[0-9A-Za-z]+$/;

describe("getOrderKeyBetween", () => {
    it("returns a first key when both sides are omitted", () => {
        expect(getOrderKeyBetween({})).toBe("a0");
    });

    it("appends after the last key", () => {
        expect(getOrderKeyBetween({ before: "a0" })).toBe("a1");
    });

    it("prepends before the first key", () => {
        expect(getOrderKeyBetween({ after: "a0" })).toBe("Zz");
    });

    it("returns a key strictly between two neighbours", () => {
        const key = getOrderKeyBetween({ before: "a0", after: "a1" });

        expect(key).toBe("a0V");
        expect("a0" < key && key < "a1").toBe(true);
    });

    it("uses only 0-9A-Za-z", () => {
        const key = getOrderKeyBetween({ before: "a0", after: "a1" });

        expect(key).toMatch(keyPattern);
    });

    it("grows slowly when appending many times", () => {
        let key = getOrderKeyBetween({});
        for (let step = 0; step < 200; step += 1) {
            const next = getOrderKeyBetween({ before: key });
            expect(key < next).toBe(true);
            key = next;
        }

        expect(key.length).toBeLessThan(8);
    });

    it("grows slowly when prepending many times", () => {
        let key = getOrderKeyBetween({});
        for (let step = 0; step < 200; step += 1) {
            const next = getOrderKeyBetween({ after: key });
            expect(next < key).toBe(true);
            key = next;
        }

        expect(key.length).toBeLessThan(8);
    });

    it("can always insert between two earlier results", () => {
        const left = getOrderKeyBetween({});
        let right = getOrderKeyBetween({ before: left });
        for (let step = 0; step < 40; step += 1) {
            const middle = getOrderKeyBetween({ before: left, after: right });
            expect(left < middle && middle < right).toBe(true);
            right = middle;
        }
    });

    it("gives the same key to two inserts at the same place", () => {
        expect(getOrderKeyBetween({ before: "a0", after: "a1" })).toBe(
            getOrderKeyBetween({ before: "a0", after: "a1" }),
        );
    });

    it("lengthens the integer part when appending past a full head", () => {
        expect(getOrderKeyBetween({ before: "az" })).toBe("b00");
        expect(getOrderKeyBetween({ before: "Yzz" })).toBe("Z0");
        expect(getOrderKeyBetween({ before: "Zz" })).toBe("a0");
    });

    it("lengthens the integer part when prepending past a full head", () => {
        expect(getOrderKeyBetween({ after: "b00" })).toBe("az");
        expect(getOrderKeyBetween({ after: "Zz" })).toBe("Zy");
        expect(getOrderKeyBetween({ after: "a0" })).toBe("Zz");
    });

    it("inserts between keys whose first fraction digits are consecutive", () => {
        expect(getOrderKeyBetween({ before: "a0A", after: "a0B1" })).toBe(
            "a0B",
        );
        expect(getOrderKeyBetween({ before: "a0", after: "a01" })).toBe("a00V");
    });

    it("uses the integer part when after has a fraction", () => {
        expect(getOrderKeyBetween({ after: "a0V" })).toBe("a0");
    });

    it("still inserts when the integer part cannot grow or shrink", () => {
        const smallest = `A${"0".repeat(26)}`;
        const maxInteger = `z${"z".repeat(26)}`;

        expect(getOrderKeyBetween({ after: `${smallest}V` })).toBe(
            `${smallest}G`,
        );
        const lowest = getOrderKeyBetween({
            after: `${smallest.slice(0, -1)}1`,
        });
        expect(lowest).toBe(`${smallest}V`);
        expect(getOrderKeyBetween({ after: lowest }) < lowest).toBe(true);
        expect(getOrderKeyBetween({ before: maxInteger })).toBe(
            `${maxInteger}V`,
        );
        expect(getOrderKeyBetween({ after: "Z0" })).toBe("Yzz");
    });

    it("throws when a key was not made by this function", () => {
        expect(() => getOrderKeyBetween({ before: "nope!" })).toThrow(
            new RangeError(
                "getOrderKeyBetween: before must be a key made by getOrderKeyBetween, received nope!",
            ),
        );
        expect(() => getOrderKeyBetween({ after: "" })).toThrow(
            new RangeError(
                "getOrderKeyBetween: after must be a key made by getOrderKeyBetween, received ",
            ),
        );
        expect(() => getOrderKeyBetween({ before: "a0V0" })).toThrow(
            RangeError,
        );
        expect(() => getOrderKeyBetween({ before: "a" })).toThrow(RangeError);
        expect(() => getOrderKeyBetween({ before: "00" })).toThrow(RangeError);
        expect(() =>
            getOrderKeyBetween({ before: `A${"0".repeat(26)}` }),
        ).toThrow(RangeError);
    });

    it("throws when before is not less than after", () => {
        expect(() => getOrderKeyBetween({ before: "a1", after: "a0" })).toThrow(
            new RangeError(
                "getOrderKeyBetween: before must be less than after, received a1",
            ),
        );
        expect(() => getOrderKeyBetween({ before: "a0", after: "a0" })).toThrow(
            RangeError,
        );
    });

    it("keeps thousands of random inserts in order", () => {
        const keys = [getOrderKeyBetween({})];
        let seed = 1;
        for (let step = 0; step < 3000; step += 1) {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            const slot = seed % (keys.length + 1);
            const before = slot === 0 ? undefined : keys[slot - 1];
            const after = slot === keys.length ? undefined : keys[slot];
            const key = getOrderKeyBetween({
                ...(before === undefined ? {} : { before }),
                ...(after === undefined ? {} : { after }),
            });
            if (before !== undefined) expect(before < key).toBe(true);
            if (after !== undefined) expect(key < after).toBe(true);
            expect(key).toMatch(keyPattern);
            keys.splice(slot, 0, key);
        }

        for (let index = 1; index < keys.length; index += 1) {
            expect((keys[index - 1] as string) < (keys[index] as string)).toBe(
                true,
            );
        }
    });
});
