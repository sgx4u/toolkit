import { describe, expect, it } from "vitest";
import { ID_ALPHABETS } from "../constants/id-alphabets.constant.js";
import { createNanoId } from "./create-nano-id.js";

describe("createNanoId", () => {
    it("gives 21 URL-safe characters by default", () => {
        const id = createNanoId();

        expect(id).toMatch(/^[0-9A-Za-z_-]{21}$/);
        expect(createNanoId()).not.toBe(id);
    });

    it("uses the asked length and alphabet", () => {
        expect(createNanoId({ length: 10_000, alphabet: "ab" })).toMatch(
            /^[ab]{10000}$/,
        );
        expect(createNanoId({ length: 1, alphabet: "ab" })).toMatch(/^[ab]$/);
        expect(createNanoId({ length: 3, alphabet: "😀😁" })).toMatch(
            /^(😀|😁){3}$/u,
        );
    });

    it("gives every character the same share", () => {
        // Every byte value once in turn: with a modulo the first six digits
        // would come up more often.
        let next = 0;
        const id = createNanoId({
            length: 1000,
            alphabet: ID_ALPHABETS.digits,
            random: (byteLength) =>
                Uint8Array.from({ length: byteLength }, () => next++ % 256),
        });

        for (const digit of ID_ALPHABETS.digits) {
            expect(id.split(digit).length - 1).toBe(100);
        }
    });

    it("accepts an alphabet of 256 characters", () => {
        const alphabet = String.fromCodePoint(
            ...Array.from({ length: 256 }, (_, index) => 0x100 + index),
        );

        expect(createNanoId({ alphabet, length: 5 })).toHaveLength(5);
        expect(() => createNanoId({ alphabet: `${alphabet}a` })).toThrow(
            RangeError,
        );
    });

    it.each([0, -1, 1.5, Number.NaN, 10_001])("refuses length %s", (length) => {
        expect(() => createNanoId({ length })).toThrow(RangeError);
    });

    it.each(["", "a", "aa", "x".repeat(600)])(
        "refuses the alphabet %j",
        (alphabet) => {
            expect(() => createNanoId({ alphabet })).toThrow(RangeError);
        },
    );

    it("throws instead of hanging on a source that picks nothing", () => {
        expect(() =>
            createNanoId({
                alphabet: "abc",
                random: (byteLength) => new Uint8Array(byteLength).fill(255),
            }),
        ).toThrow(RangeError);
    });
});
