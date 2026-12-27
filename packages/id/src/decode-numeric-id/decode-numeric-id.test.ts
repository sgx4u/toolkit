import { describe, expect, it } from "vitest";
import { ID_ALPHABETS } from "../constants/id-alphabets.constant.js";
import { encodeNumericId } from "../encode-numeric-id/encode-numeric-id.js";
import { writeNumericId } from "../utils/numeric-id.util.js";
import { decodeNumericId } from "./decode-numeric-id.js";

describe("decodeNumericId", () => {
    it("reads a text of the encoder", () => {
        expect(decodeNumericId({ text: "nefiNU" })).toBe(1234);
    });

    it("reads only the length the encoder writes", () => {
        // Every text one longer than the minimum, of an alphabet of two. Half
        // of the 8 numbers need 3 characters.
        const options = { alphabet: "ab", minimumLength: 2 };
        const ids: unknown[] = [];
        for (let index = 0; index < 8; index += 1) {
            const text = [...index.toString(2).padStart(3, "0")]
                .map((digit) => (digit === "0" ? "a" : "b"))
                .join("");
            const id = decodeNumericId({ text, ...options });

            if (id !== undefined) {
                expect(encodeNumericId({ id, ...options })).toBe(text);
                ids.push(id);
            }
        }
        expect(ids.sort()).toEqual([4, 5, 6, 7]);
    });

    it.each(["", "abc", "abc-ef", "a".repeat(12), "a".repeat(100_000)])(
        "gives undefined for %j",
        (text) => {
            expect(decodeNumericId({ text })).toBeUndefined();
        },
    );

    it("gives undefined past 64 bits", () => {
        const characters = [...ID_ALPHABETS.base62];
        const textOf = (value: bigint): string =>
            writeNumericId({ characters, length: 11, value });

        expect(decodeNumericId({ text: textOf(2n ** 64n - 1n) })).toBe(
            2n ** 64n - 1n,
        );
        expect(decodeNumericId({ text: textOf(2n ** 64n) })).toBeUndefined();
    });

    it("refuses bad options", () => {
        expect(() =>
            decodeNumericId({ text: "a", minimumLength: Number.NaN }),
        ).toThrow(RangeError);
    });
});
