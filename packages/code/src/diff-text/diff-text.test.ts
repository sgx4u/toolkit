import { describe, expect, it } from "vitest";
import { diffText } from "./diff-text.js";
import type { DiffTextPartType } from "./diff-text.type.js";

describe("diffText", () => {
    it("never writes a delete right after an insert", () => {
        let texts = [""];
        for (let length = 0; length < 4; length += 1) {
            texts = [
                "",
                ...texts.flatMap((text) => [
                    `a${text}`,
                    `b${text}`,
                    `c${text}`,
                ]),
            ];
        }
        for (const first of texts) {
            for (const second of texts) {
                const types = diffText({ first, second, unit: "grapheme" })
                    .map((part) => part.type)
                    .join(" ");

                expect(types).not.toContain("insert delete");
            }
        }
    });

    it("reconstructs both texts and compares words when no unit is given", () => {
        const parts = diffText({ first: "a b", second: "a c" });
        expect(joinSide(parts, "first")).toBe("a b");
        expect(joinSide(parts, "second")).toBe("a c");
        expect(parts.some((part) => part.type === "delete")).toBe(true);
        expect(parts.some((part) => part.type === "insert")).toBe(true);
    });

    it("compares lines, words and graphemes", () => {
        const lines = diffText({
            first: "a\nb\n",
            second: "a\nc\n",
            unit: "line",
        });
        expect(joinSide(lines, "first")).toBe("a\nb\n");
        expect(joinSide(lines, "second")).toBe("a\nc\n");

        const graphemes = diffText({
            first: "cat",
            second: "car",
            unit: "grapheme",
        });
        expect(graphemes).toEqual([
            { type: "equal", text: "ca" },
            { type: "delete", text: "t" },
            { type: "insert", text: "r" },
        ]);
    });

    it("returns an empty list for two empty texts", () => {
        expect(diffText({ first: "", second: "" })).toEqual([]);
        expect(diffText({ first: "", second: "", unit: "line" })).toEqual([]);
    });

    it("keeps a family emoji as one grapheme", () => {
        const parts = diffText({
            first: "👨‍👩‍👧",
            second: "👨‍👩‍👧!",
            unit: "grapheme",
        });
        expect(joinSide(parts, "second")).toBe("👨‍👩‍👧!");
    });

    it("stays usable on two very different texts of 10,000 lines", () => {
        const first = Array.from(
            { length: 10_000 },
            (_, index) => `a${index}`,
        ).join("\n");
        const second = Array.from(
            { length: 10_000 },
            (_, index) => `b${index}`,
        ).join("\n");
        const started = Date.now();
        const parts = diffText({ first, second, unit: "line" });
        expect(Date.now() - started).toBeLessThan(4000);
        expect(joinSide(parts, "first")).toBe(first);
        expect(joinSide(parts, "second")).toBe(second);
    });

    it("matches a brute-force reconstruction on random short texts", () => {
        let checked = 0;
        for (let trial = 0; trial < 40; trial += 1) {
            const first = randomText(trial);
            const second = randomText(trial + 17);
            const parts = diffText({ first, second, unit: "grapheme" });
            expect(joinSide(parts, "first")).toBe(first);
            expect(joinSide(parts, "second")).toBe(second);
            checked += 1;
        }
        expect(checked).toBe(40);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ first: "a", second: "b" });
        diffText(input);
        expect(input).toEqual({ first: "a", second: "b" });
    });

    it("compares words even when the text has several lines", () => {
        expect(
            diffText({ first: "one two\nthree", second: "one 2\nthree" }),
        ).toEqual([
            { type: "equal", text: "one " },
            { type: "delete", text: "two" },
            { type: "insert", text: "2" },
            { type: "equal", text: "\nthree" },
        ]);
    });

    it("keeps each line break with its line", () => {
        expect(
            diffText({ first: "a\r\nb\rc", second: "a\r\nc", unit: "line" }),
        ).toEqual([
            { type: "equal", text: "a\r\n" },
            { type: "delete", text: "b\r" },
            { type: "equal", text: "c" },
        ]);
    });

    it("finds the shortest edit", () => {
        for (let trial = 0; trial < 300; trial += 1) {
            const first = randomText(trial);
            const second = randomText(trial * 7 + 1);
            const changed = diffText({ first, second, unit: "grapheme" })
                .filter((part) => part.type !== "equal")
                .reduce((total, part) => total + part.text.length, 0);
            const shared = measureLongestShared(first, second);
            expect(changed).toBe(first.length + second.length - 2 * shared);
        }
    });

    it("keeps the shared start and end when the edit is too long to search", () => {
        const middle = (letter: string) =>
            Array.from({ length: 2_000 }, (_, index) => `${letter}${index}\n`);
        const first = ["start\n", ...middle("a"), "end\n"].join("");
        const second = ["start\n", ...middle("b"), "end\n"].join("");

        expect(
            diffText({ first, second, unit: "line" }).map((part) => part.type),
        ).toEqual(["equal", "delete", "insert", "equal"]);
    });
});

/** Joins the parts that belong to `first` or `second`. */
function joinSide(
    parts: readonly DiffTextPartType[],
    side: "first" | "second",
) {
    return parts
        .filter((part) =>
            side === "first" ? part.type !== "insert" : part.type !== "delete",
        )
        .map((part) => part.text)
        .join("");
}

/** A short deterministic text for the reconstruction sweep. */
function randomText(seed: number): string {
    const alphabet = "abcd ";
    let text = "";
    let value = seed * 17 + 3;
    const length = (value % 8) + 1;
    for (let index = 0; index < length; index += 1) {
        value = (value * 33 + 7) % 997;
        text += alphabet.charAt(value % alphabet.length);
    }
    return text;
}

/** The length of the longest common subsequence, by the plain table method. */
function measureLongestShared(first: string, second: string): number {
    let previous = new Array<number>(second.length + 1).fill(0);
    for (const letter of first) {
        const row = [0];
        for (let index = 1; index <= second.length; index += 1) {
            row.push(
                letter === second[index - 1]
                    ? previous[index - 1]! + 1
                    : Math.max(previous[index]!, row[index - 1]!),
            );
        }
        previous = row;
    }

    return previous[second.length]!;
}
