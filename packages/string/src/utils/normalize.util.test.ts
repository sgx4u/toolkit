import { describe, expect, it } from "vitest";
import { limitMarkRuns } from "./normalize.util.js";

describe("limitMarkRuns", () => {
    it("cuts a run of millions of marks", () => {
        expect(limitMarkRuns("a" + "\u0301".repeat(5_000_000) + "b")).toBe(
            "a" + "\u0301".repeat(30) + "b",
        );
    });

    it("keeps at most 30 marks in a run", () => {
        expect(limitMarkRuns("a" + "\u0301".repeat(40))).toBe(
            "a" + "\u0301".repeat(30),
        );
        expect(limitMarkRuns("a\u0301b")).toBe("a\u0301b");
    });
});
