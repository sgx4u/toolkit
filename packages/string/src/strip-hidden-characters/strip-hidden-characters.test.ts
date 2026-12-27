import { describe, expect, it } from "vitest";
import { hasHiddenCharacters } from "../has-hidden-characters/has-hidden-characters.js";
import { stripHiddenCharacters } from "./strip-hidden-characters.js";

describe("stripHiddenCharacters", () => {
    it.each([
        ["pay\u200Bpal", "paypal"],
        ["\u{E0041}a\u{E0042}", "a"],
        ["👨‍👩‍👧\u200B", "👨‍👩‍👧"],
        ["😀\u200B\uFE0F", "😀"],
        ["plain", "plain"],
        ["", ""],
        ["\uD800\u200B", "\uD800"],
    ])("cleans %j", (text, expected) => {
        expect(stripHiddenCharacters(text)).toBe(expected);
    });

    it("removes only the kinds asked for", () => {
        expect(
            stripHiddenCharacters({
                text: "a\u200B\u202Eb",
                kinds: ["bidi"],
            }),
        ).toBe("a\u200Bb");
    });

    it("leaves nothing hidden in random texts", () => {
        const parts = [
            ..."a1# \t\n.\u0000\u00AD\u034F\u061C\u200B\u200C\u200D\u200E\u2060",
            ..."\u2800\u3164\uFE00\uFE0E\uFE0F\u20E3\u2229\u2764\u845B\u{E0100}",
            ..."\u{1F600}\u{1F3FD}\u{1F3F4}\u{E0062}\u{E0065}\u{E0067}\u{E006E}",
            ..."\u{E007F}\u0628\u06F1\u05D0\u0915\u094D\u1780\u17B4\u17B5",
            ..."\u1820\u180A\u180B\u180E\u180F",
        ];
        const kindSets = [
            undefined,
            ["invisible"],
            ["variation-selector"],
            ["blank", "tag"],
        ] as const;
        // A fixed seed, so a failure repeats.
        let seed = 1;
        const pick = (count: number): number => {
            seed = (seed * 48_271) % 2_147_483_647;
            return seed % count;
        };
        const failures: string[] = [];

        for (let round = 0; round < 40_000; round += 1) {
            const text = Array.from(
                { length: 1 + pick(8) },
                () => parts[pick(parts.length)],
            ).join("");
            const chosen = kindSets[pick(kindSets.length)];
            const kinds = chosen === undefined ? {} : { kinds: [...chosen] };
            const stripped = stripHiddenCharacters({ text, ...kinds });

            if (hasHiddenCharacters({ text: stripped, ...kinds }))
                failures.push(text);
        }

        expect(failures.slice(0, 5)).toEqual([]);
    });

    it("makes no hidden character of two halves it brings together", () => {
        const stripped = stripHiddenCharacters(
            "Hi\uDB40\u200B\uDC72\uDB40\u200B\u0000\uDC75",
        );

        expect(stripped).toBe("Hi\uDB40\uFFFD\uDC72\uDB40\uFFFD\uDC75");
        expect(hasHiddenCharacters(stripped)).toBe(false);
    });

    it("keeps one of a doubled non-joiner", () => {
        const doubled = "\u0645\u06CC\u200C\u200C\u0634\u0648\u062F";

        expect(stripHiddenCharacters(doubled)).toBe(
            "\u0645\u06CC\u200C\u0634\u0648\u062F",
        );
        expect(stripHiddenCharacters("\u0645\u200C\u200C\u200B\u0634")).toBe(
            "\u0645\u0634",
        );
    });
});
