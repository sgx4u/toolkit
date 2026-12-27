import { describe, expect, it } from "vitest";
import { ID_ALPHABETS } from "../constants/id-alphabets.constant.js";
import { decodeNumericId } from "../decode-numeric-id/decode-numeric-id.js";
import { encodeNumericId } from "./encode-numeric-id.js";

describe("encodeNumericId", () => {
    it("writes neighbours that look unrelated", () => {
        expect([1234, 1235].map((id) => encodeNumericId({ id }))).toEqual([
            "nefiNU",
            "gYoxAP",
        ]);
    });

    it("lets neighbours share a character about as often as chance does", () => {
        const texts = Array.from({ length: 5001 }, (_, id) =>
            encodeNumericId({
                id,
                alphabet: ID_ALPHABETS.digits,
                minimumLength: 8,
            }),
        );

        for (let position = 0; position < 8; position += 1) {
            const shared = texts.filter(
                (text, id) => text[position] === texts[id - 1]?.[position],
            ).length;
            // Chance gives 500 of 5000.
            expect(shared).toBeLessThan(650);
        }
    });

    it.each([
        { size: 10, minimumLength: 32 },
        { size: 10, minimumLength: 64 },
        { size: 20, minimumLength: 32 },
        { size: 50, minimumLength: 16 },
        { size: 50, minimumLength: 64 },
        { size: 62, minimumLength: 64 },
    ])("hides the order in long texts too, with %j", (options) => {
        const alphabet = ID_ALPHABETS.base62.slice(0, options.size);
        const texts = Array.from({ length: 1001 }, (_, id) =>
            encodeNumericId({
                id,
                alphabet,
                minimumLength: options.minimumLength,
            }),
        );

        let shared = 0;
        for (let id = 1; id < texts.length; id += 1) {
            const previous = texts[id - 1]!;
            shared += [...texts[id]!].filter(
                (character, position) => character === previous[position],
            ).length;
        }
        const chance = (1000 * options.minimumLength) / options.size;
        expect(shared / chance).toBeLessThan(1.1);
    });

    // Applications store these texts, so they must never change.
    it.each([
        [{ id: 1234, alphabet: "zyxwvutsrqponmlkjihgfedcba" }, "rqzlbr"],
        [{ id: 1235, alphabet: "zyxwvutsrqponmlkjihgfedcba" }, "ussorh"],
        [{ id: 1234, minimumLength: 12 }, "qfgWq60bnH5J"],
        [{ id: 12_345_678_901_234_567_890n }, "zwUuXsuy42Z"],
        [{ id: 2n ** 64n - 1n }, "vQgzfqxcNXf"],
        [
            { id: 1234, minimumLength: 64 },
            "BBYlFVOO86jFpUwfyLGWiSL6uL6F6cSSe5fSTYb1FOr1s6OzLq5iRtmOv1kZTwif",
        ],
        [
            { id: 1234, alphabet: ID_ALPHABETS.digits, minimumLength: 64 },
            "3209957470131526794261424096913199209202020471702147556639662930",
        ],
    ])("writes %o as the same text in every version", (argument, text) => {
        expect(encodeNumericId(argument)).toBe(text);
    });

    it.each([
        { alphabet: ID_ALPHABETS.base62, minimumLength: 1 },
        { alphabet: ID_ALPHABETS.digits, minimumLength: 3 },
        { alphabet: "ab", minimumLength: 1 },
        { alphabet: "xyz", minimumLength: 6 },
    ])("gives each number its own text with %j", (options) => {
        const texts = Array.from({ length: 2000 }, (_, id) => {
            const text = encodeNumericId({ id, ...options });
            expect(decodeNumericId({ text, ...options })).toBe(id);

            return text;
        });

        expect(new Set(texts).size).toBe(2000);
    });

    it("writes and reads the longest minimum length", () => {
        const text = encodeNumericId({ id: 1234, minimumLength: 64 });

        expect(text).toHaveLength(64);
        expect(decodeNumericId({ text, minimumLength: 64 })).toBe(1234);
    });

    it("writes the largest numbers", () => {
        for (const id of [Number.MAX_SAFE_INTEGER, 2n ** 64n - 1n]) {
            const text = encodeNumericId({ id });

            expect(decodeNumericId({ text })).toBe(id);
        }
    });

    it("writes the same text for a number and a bigint", () => {
        expect(encodeNumericId({ id: 7n })).toBe(encodeNumericId({ id: 7 }));
        expect(encodeNumericId({ id: 0n })).toBe(encodeNumericId({ id: 0 }));
    });

    it.each([-1, 1.5, Number.NaN, 2 ** 53, -1n, 2n ** 64n])(
        "refuses id %s",
        (id) => {
            expect(() => encodeNumericId({ id })).toThrow(RangeError);
        },
    );

    it("refuses bad options", () => {
        expect(() => encodeNumericId({ id: 1, minimumLength: 0 })).toThrow(
            RangeError,
        );
        expect(() => encodeNumericId({ id: 1, minimumLength: 65 })).toThrow(
            RangeError,
        );
        expect(() => encodeNumericId({ id: 1, alphabet: "a" })).toThrow(
            RangeError,
        );
    });
});
