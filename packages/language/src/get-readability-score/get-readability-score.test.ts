import { describe, expect, it } from "vitest";
import { getReadabilityScore } from "./get-readability-score.js";

describe("getReadabilityScore", () => {
    it("returns zeros for empty text", () => {
        expect(getReadabilityScore("")).toEqual({
            fleschReadingEase: 0,
            fleschKincaidGrade: 0,
        });
        expect(getReadabilityScore("😀")).toEqual({
            fleschReadingEase: 0,
            fleschKincaidGrade: 0,
        });
    });

    it("scores a short English sentence", () => {
        const score = getReadabilityScore("The cat sat on the mat.");
        expect(score.fleschReadingEase).toBeCloseTo(116.145);
        expect(score.fleschKincaidGrade).toBeCloseTo(-1.45);
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        const score = getReadabilityScore("The cat sat. ".repeat(5_000));
        expect(score.fleschReadingEase).toBeGreaterThan(0);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("leaves words made of digits out of both scores", () => {
        expect(
            getReadabilityScore("In 2024, 500 people paid $1,000,000."),
        ).toEqual(getReadabilityScore("In, people paid."));
        expect(getReadabilityScore("3.14, 7% and 1,000.")).toEqual(
            getReadabilityScore("And."),
        );
        expect(getReadabilityScore("2024.")).toEqual({
            fleschReadingEase: 0,
            fleschKincaidGrade: 0,
        });
    });
});
