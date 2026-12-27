import { describe, expect, it } from "vitest";
import { getColorDifference } from "../get-color-difference/get-color-difference.js";
import { simulateColorBlindness } from "../simulate-color-blindness/simulate-color-blindness.js";
import { findConfusableColors } from "./find-confusable-colors.js";

describe("findConfusableColors", () => {
    it("lists a close pair and leaves a distant pair out", () => {
        const pairs = findConfusableColors({
            colors: ["#ff0000", "#fe0000", "#0000ff"],
            visions: ["normal"],
        })!;

        expect(pairs).toHaveLength(1);
        expect(pairs[0]).toMatchObject({
            first: "#ff0000",
            second: "#fe0000",
            firstIndex: 0,
            secondIndex: 1,
            vision: "normal",
        });
        expect(pairs[0]!.difference).toBe(
            getColorDifference({ first: "#ff0000", second: "#fe0000" }),
        );
    });

    it("gives undefined for a threshold that is not a number", () => {
        expect(
            findConfusableColors({
                colors: ["#ff0000", "#fe0000"],
                threshold: Number.NaN,
            }),
        ).toBeUndefined();
    });

    it("uses 10 as the default threshold", () => {
        const close = getColorDifference({
            first: "#777777",
            second: "#7a7a7a",
        })!;
        expect(close).toBeLessThan(10);
        expect(
            findConfusableColors({
                colors: ["#777777", "#7a7a7a"],
                visions: ["normal"],
            }),
        ).toHaveLength(1);
        expect(
            findConfusableColors({
                colors: ["#777777", "#7a7a7a"],
                visions: ["normal"],
                threshold: close,
            }),
        ).toHaveLength(0);
    });

    it("compares under each vision type, including simulated blindness", () => {
        const colors = ["#ff0000", "#00aa00"] as const;
        const pairs = findConfusableColors({
            colors,
            threshold: 40,
        })!;
        const visions = new Set(pairs.map((pair) => pair.vision));

        expect(visions.size).toBeGreaterThan(0);
        expect(visions.has("normal")).toBe(false);
        for (const pair of pairs) {
            const first =
                pair.vision === "normal"
                    ? pair.first
                    : simulateColorBlindness({
                          color: pair.first,
                          vision: pair.vision,
                      })!;
            const second =
                pair.vision === "normal"
                    ? pair.second
                    : simulateColorBlindness({
                          color: pair.second,
                          vision: pair.vision,
                      })!;
            expect(pair.difference).toBeCloseTo(
                getColorDifference({ first, second })!,
                10,
            );
        }
    });

    it("matches a brute-force scan of a small palette", () => {
        const colors = ["#112233", "#122334", "#abcdef", "#000000", "#ffffff"];
        const threshold = 12;
        const expected: Array<{
            firstIndex: number;
            secondIndex: number;
            vision: string;
        }> = [];
        for (const vision of [
            "normal",
            "protanopia",
            "deuteranopia",
            "tritanopia",
            "achromatopsia",
        ] as const) {
            for (
                let firstIndex = 0;
                firstIndex < colors.length;
                firstIndex += 1
            ) {
                for (
                    let secondIndex = firstIndex + 1;
                    secondIndex < colors.length;
                    secondIndex += 1
                ) {
                    const first =
                        vision === "normal"
                            ? colors[firstIndex]!
                            : simulateColorBlindness({
                                  color: colors[firstIndex]!,
                                  vision,
                              })!;
                    const second =
                        vision === "normal"
                            ? colors[secondIndex]!
                            : simulateColorBlindness({
                                  color: colors[secondIndex]!,
                                  vision,
                              })!;
                    if (getColorDifference({ first, second })! < threshold) {
                        expected.push({ firstIndex, secondIndex, vision });
                    }
                }
            }
        }

        expect(
            findConfusableColors({ colors, threshold })!.map((pair) => ({
                firstIndex: pair.firstIndex,
                secondIndex: pair.secondIndex,
                vision: pair.vision,
            })),
        ).toEqual(expected);
    });

    it("gives an empty list for fewer than two colors", () => {
        expect(findConfusableColors({ colors: [] })).toEqual([]);
        expect(findConfusableColors({ colors: ["red"] })).toEqual([]);
    });

    it("gives undefined when a string is not a color", () => {
        expect(
            findConfusableColors({ colors: ["red", "nope"] }),
        ).toBeUndefined();
    });

    it("returns the colors as they were passed", () => {
        const first = { red: 255, green: 0, blue: 0 };
        const second = { red: 254, green: 0, blue: 0 };
        const pairs = findConfusableColors({
            colors: [first, second],
            visions: ["normal"],
        })!;

        expect(pairs[0]!.first).toBe(first);
        expect(pairs[0]!.second).toBe(second);
    });

    it("does not change its arguments", () => {
        const colors = Object.freeze([
            Object.freeze({ red: 1, green: 2, blue: 3 }),
            Object.freeze({ red: 4, green: 5, blue: 6 }),
        ]);

        findConfusableColors({ colors, visions: ["normal"] });
        expect(colors[0]).toEqual({ red: 1, green: 2, blue: 3 });
    });
});
