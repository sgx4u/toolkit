import { describe, expect, it } from "vitest";
import { findOccurrences } from "./find-occurrences.util.js";

describe("findOccurrences", () => {
    it("finds every place, overlapping ones too", () => {
        expect([...findOccurrences("aaaa", "aa")]).toEqual([0, 1, 2]);
        expect([...findOccurrences("abababca", "ababc")]).toEqual([2]);
        expect([...findOccurrences("abc", "abcd")]).toEqual([]);
    });

    it("agrees with looking at every place", () => {
        /** The letters `a` and `b` for the bits of `value`, `length` long. */
        const write = (value: number, length: number): string =>
            value
                .toString(2)
                .padStart(length, "0")
                .replaceAll("0", "a")
                .replaceAll("1", "b");
        const text = "abaababaabaababaababaabaababaabaabbbabbaaab";

        for (let length = 1; length <= 7; length += 1) {
            for (let value = 0; value < 2 ** length; value += 1) {
                const needle = write(value, length);
                const places = Array.from(text, (_, index) => index).filter(
                    (index) => text.startsWith(needle, index),
                );
                expect([...findOccurrences(text, needle)]).toEqual(places);
            }
        }
    });
});
