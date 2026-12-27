import { describe, expect, it } from "vitest";
import { replaceMany } from "./replace-many.js";

describe("replaceMany", () => {
    it("replaces in one pass and prefers the longest search", () => {
        expect(
            replaceMany({
                text: "cat catalog",
                replacements: { cat: "dog", catalog: "list" },
            }),
        ).toBe("dog list");
        expect(
            replaceMany({
                text: "aaa",
                replacements: [
                    ["a", "b"],
                    ["aa", "c"],
                ],
            }),
        ).toBe("cb");
    });

    it("does not search a replacement again and keeps $ literal", () => {
        expect(
            replaceMany({
                text: "ab",
                replacements: { a: "b", b: "c" },
            }),
        ).toBe("bc");
        expect(
            replaceMany({
                text: "a$b",
                replacements: [["$", "x"]],
            }),
        ).toBe("axb");
        expect(
            replaceMany({
                text: "a",
                replacements: { a: "$&" },
            }),
        ).toBe("$&");
    });

    it("ignores an empty search and can ignore case", () => {
        expect(
            replaceMany({
                text: "Hello",
                replacements: { "": "x", hello: "Hi" },
                ignoreCase: true,
            }),
        ).toBe("Hi");
    });

    it("skips a match that splits a grapheme", () => {
        expect(
            replaceMany({
                text: "e\u0301 e",
                replacements: { e: "x" },
            }),
        ).toBe("e\u0301 x");
    });

    it("matches a left-to-right longest replacement on random text", () => {
        let checked = 0;
        for (let trial = 0; trial < 30; trial += 1) {
            const text = `ab${"cab".repeat(trial % 5)}c`;
            const replacements = { a: "A", ab: "Z", c: "C" };
            expect(replaceMany({ text, replacements })).toBe(
                bruteReplace(text, replacements),
            );
            checked += 1;
        }
        expect(checked).toBe(30);
    });

    it("finishes a long text quickly", () => {
        const text = "ab".repeat(50_000);
        const started = Date.now();
        expect(
            replaceMany({ text, replacements: { a: "x", b: "y" } }).length,
        ).toBe(text.length);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("swaps two words", () => {
        expect(
            replaceMany({
                text: "left right left",
                replacements: { left: "right", right: "left" },
            }),
        ).toBe("right left right");
    });

    it("takes a shorter search when the longest one ends inside a grapheme", () => {
        expect(
            replaceMany({
                text: "abe\u0301",
                replacements: { ab: "x", abe: "y" },
            }),
        ).toBe("xe\u0301");
    });

    it("uses the last of two searches that differ only by case", () => {
        expect(
            replaceMany({
                text: "OK",
                replacements: [
                    ["ok", "first"],
                    ["OK", "second"],
                ],
                ignoreCase: true,
            }),
        ).toBe("second");
    });

    it("agrees with a simple scan for overlapping searches", () => {
        const searches = ["a", "ab", "aba", "bab", "bb", "cab", "abcab", "ca"];
        for (let seed = 1; seed <= 200; seed += 1) {
            let value = seed;
            let text = "";
            for (let index = 0; index < 40; index += 1) {
                value = (value * 48_271) % 2_147_483_647;
                text += "abc".charAt(value % 3);
            }
            const replacements = Object.fromEntries(
                searches
                    .filter((_, index) => ((seed >> index) & 1) === 1)
                    .map((search, index) => [search, `<${index}>`]),
            );
            expect(replaceMany({ text, replacements })).toBe(
                bruteReplace(text, replacements),
            );
        }
    });

    it("stays fast when each search holds the one before it", () => {
        const replacements = Object.fromEntries(
            Array.from({ length: 1_000 }, (_, index) => [
                "a".repeat(index + 1),
                "x",
            ]),
        );
        const started = Date.now();
        expect(replaceMany({ text: "a".repeat(100_000), replacements })).toBe(
            "x".repeat(100),
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("tells upper from lower case by default", () => {
        expect(replaceMany({ text: "a A", replacements: { a: "b" } })).toBe(
            "b A",
        );
    });
});

/** Longest-match replacement from left to right, for the sweep. */
function bruteReplace(
    text: string,
    replacements: Record<string, string>,
): string {
    const searches = Object.keys(replacements).sort(
        (left, right) => right.length - left.length,
    );
    let result = "";
    let index = 0;
    while (index < text.length) {
        const hit = searches.find((search) => text.startsWith(search, index));
        if (hit === undefined) {
            result += text.charAt(index);
            index += 1;
            continue;
        }
        result += replacements[hit];
        index += hit.length;
    }
    return result;
}
