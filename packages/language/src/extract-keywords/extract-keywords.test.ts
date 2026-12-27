import { describe, expect, it } from "vitest";
import { extractKeywords } from "./extract-keywords.js";

describe("extractKeywords", () => {
    it("ranks by count, then first appearance", () => {
        expect(extractKeywords("cat hat cat")).toEqual([
            { keyword: "cat", count: 2 },
            { keyword: "hat", count: 1 },
        ]);
        expect(extractKeywords("the cat and the hat")).toEqual([
            { keyword: "cat", count: 1 },
            { keyword: "hat", count: 1 },
        ]);
        expect(extractKeywords({ text: "cat hat cat", limit: 1 })).toEqual([
            { keyword: "cat", count: 2 },
        ]);
        expect(extractKeywords("")).toEqual([]);
        expect(extractKeywords({ text: "cat", limit: 0 })).toEqual([]);
    });

    it.each([
        [2.7, 2],
        [-1, 0],
        [Number.NaN, 0],
        [Number.POSITIVE_INFINITY, 3],
    ])("reads the limit %d as %d", (limit, length) => {
        expect(extractKeywords({ text: "cat hat bat", limit })).toHaveLength(
            length,
        );
    });

    it("counts a word in any case and keeps its first form", () => {
        expect(extractKeywords("Cat's Cat cat, don't CAT")).toEqual([
            { keyword: "Cat", count: 3 },
            { keyword: "Cat's", count: 1 },
        ]);
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(extractKeywords("cat ".repeat(20_000))[0]).toEqual({
            keyword: "cat",
            count: 20_000,
        });
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each(["tr", "az-Latn-AZ"])(
        "pairs İ with i and I with ı in %s",
        (locale) => {
            expect(
                extractKeywords({ text: "İzmir İZMİR izmir", locale }),
            ).toEqual([{ keyword: "İzmir", count: 3 }]);
            expect(extractKeywords({ text: "IŞIK ışık", locale })).toEqual([
                { keyword: "IŞIK", count: 2 },
            ]);
        },
    );

    it("keeps a Lithuanian accented capital with its small letter", () => {
        expect(extractKeywords({ text: "Ì ì", locale: "lt" })).toEqual([
            { keyword: "Ì", count: 2 },
        ]);
    });

    it("counts both accent forms and both apostrophes as one", () => {
        const accented = `café ${"café".normalize("NFD")}`;

        expect(extractKeywords(accented)).toEqual([
            { keyword: "café", count: 2 },
        ]);
        expect(extractKeywords("banana’s banana's")).toEqual([
            { keyword: "banana’s", count: 2 },
        ]);
    });
});
