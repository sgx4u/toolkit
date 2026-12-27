import { describe, expect, it } from "vitest";
import {
    findQuote,
    matchesSearchQuery,
    parseSearchQuery,
    searchItems,
} from "./index.js";

/**
 * A number is whole in every script, also in one written without spaces,
 * whose letters need no break between words.
 */
describe("digits of scripts written without spaces", () => {
    it.each([
        ["Thai", "๑๕", "๕", "ราคา"],
        ["Lao", "໑໕", "໕", "ລາຄາ"],
        ["Khmer", "១៥", "៥", "តម្លៃ"],
        ["Myanmar", "၁၅", "၅", "ဈေး"],
    ])("keep a %s number whole", (_, number, lastDigit, word) => {
        for (const text of [`${word} ${number}`, `${word}${number}`]) {
            const find = (query: string): unknown[] => [
                findQuote({ quote: query, text }),
                searchItems({ items: [text], query, fields: [String] })[0]
                    ?.matches[0]?.ranges,
                matchesSearchQuery({ terms: parseSearchQuery(query), text }),
            ];
            const start = text.length - number.length;
            const range = { start, end: text.length };

            expect(find(lastDigit)).toEqual([undefined, undefined, false]);
            expect(find(number)).toEqual([
                { ...range, similarity: 1 },
                [range],
                true,
            ]);
        }
    });

    it("does not find the end of a larger price", () => {
        expect(
            findQuote({ quote: "๕,๐๐๐ บาท", text: "ราคา ๑๕,๐๐๐ บาท" }),
        ).toBeUndefined();
    });
});
