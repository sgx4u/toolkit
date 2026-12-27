import { describe, expect, it } from "vitest";
import { joinItems } from "./join-items.js";

describe("joinItems", () => {
    it("joins with a comma and a space by default", () => {
        expect(joinItems({ array: ["A", "B", "C"] })).toBe("A, B, C");
    });

    it("accepts a bare array", () => {
        expect(joinItems(["A", "B"])).toBe("A, B");
        expect(joinItems([1, 2, 3])).toBe("1, 2, 3");
    });

    it("uses separator between every pair", () => {
        expect(joinItems({ array: ["A", "B", "C"], separator: "-" })).toBe(
            "A-B-C",
        );
    });

    it("uses lastSeparator before the last item", () => {
        expect(
            joinItems({ array: ["A", "B", "C"], lastSeparator: ", and " }),
        ).toBe("A, B, and C");
        expect(
            joinItems({
                array: ["A", "B", "C", "D"],
                separator: "; ",
                lastSeparator: " or ",
            }),
        ).toBe("A; B; C or D");
    });

    it("uses only lastSeparator for two items", () => {
        expect(
            joinItems({
                array: ["A", "B"],
                separator: "; ",
                lastSeparator: " and ",
            }),
        ).toBe("A and B");
    });

    it("returns the formatted item for one item", () => {
        expect(
            joinItems({ array: ["A"], separator: "-", lastSeparator: "+" }),
        ).toBe("A");
    });

    it("returns an empty string for an empty array", () => {
        expect(joinItems([])).toBe("");
        expect(joinItems({ array: [], separator: "-" })).toBe("");
    });

    it("accepts empty separators", () => {
        expect(joinItems({ array: ["A", "B", "C"], separator: "" })).toBe(
            "ABC",
        );
        expect(
            joinItems({
                array: ["A", "B", "C"],
                separator: "",
                lastSeparator: "&",
            }),
        ).toBe("AB&C");
    });

    it("formats each item with its index", () => {
        expect(
            joinItems({
                array: ["a", "b", "c"],
                format: (item, index) => `${index}:${item.toUpperCase()}`,
            }),
        ).toBe("0:A, 1:B, 2:C");
    });

    it("does not mutate the input", () => {
        const array = Object.freeze(["A", "B"]);

        joinItems({ array });

        expect(array).toEqual(["A", "B"]);
    });
});
