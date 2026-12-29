import { getLevenshteinDistance } from "@sgx4u/string";
import { describe, expect, it } from "vitest";
import { findClosestPassage } from "./find-closest-passage.util.js";
import type { ClosestPassageType } from "./find-closest-passage.util.js";

describe("findClosestPassage", () => {
    it("agrees with trying every allowed passage, past one word of bits", () => {
        let state = 11;
        const random = (limit: number): number => {
            state = (state * 48_271) % 2_147_483_647;

            return state % limit;
        };
        const write = (length: number): string =>
            Array.from({ length }, () => "abc"[random(3)]).join("");
        const mark = (length: number, odds: number): Uint8Array =>
            Uint8Array.from({ length }, () => (random(odds) === 0 ? 1 : 0));

        for (let round = 0; round < 600; round += 1) {
            const isLong = round % 10 === 0;
            const pattern = write(1 + random(isLong ? 100 : 6));
            const text = write(random(isLong ? 150 : 14));
            const odds = 1 + random(4);
            const canStart = mark(text.length + 1, odds);
            const canEnd = mark(text.length + 1, odds);
            const argument = { pattern, text, canStart, canEnd };
            expect(findClosestPassage(argument)).toEqual(tryAll(argument));
        }
    });
});

/** The closest allowed passage, the first and shortest, by trying each. */
function tryAll({
    pattern,
    text,
    canStart,
    canEnd,
}: {
    pattern: string;
    text: string;
    canStart: Uint8Array;
    canEnd: Uint8Array;
}): ClosestPassageType | undefined {
    let best: ClosestPassageType | undefined;
    for (let start = 0; start <= text.length; start += 1) {
        for (let end = start + 1; end <= text.length; end += 1) {
            if (!canStart[start] || !canEnd[end]) continue;
            const distance = getLevenshteinDistance({
                first: pattern,
                second: text.slice(start, end),
                unit: "codeUnit",
            }) as number;
            if (distance < (best?.distance ?? pattern.length)) {
                best = { start, end, distance };
            }
        }
    }

    return best;
}
