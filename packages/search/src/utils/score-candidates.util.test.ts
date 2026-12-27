import { describe, expect, it } from "vitest";
import { scoreCandidates } from "./score-candidates.util.js";

describe("scoreCandidates", () => {
    it("keeps candidates that reach the minimum and skips a bound overflow", () => {
        const matches = scoreCandidates({
            text: "cat",
            algorithm: "jaro-winkler",
            ignoreCase: true,
            minimumScore: 0.8,
            candidates: ["car", "dog"],
        });
        expect(matches.map((match) => match.text)).toEqual(["car"]);

        const overflow = scoreCandidates({
            text: "a".repeat(4001),
            algorithm: "jaro-winkler",
            ignoreCase: true,
            minimumScore: 0,
            candidates: ["a".repeat(4001), "cat"],
        });
        expect(overflow.map((match) => match.text)).toEqual(["cat"]);
    });

    it("does not change a frozen candidate list", () => {
        const candidates = Object.freeze(["car", "dog"]);
        expect(
            scoreCandidates({
                text: "cat",
                algorithm: "dice",
                ignoreCase: true,
                minimumScore: 0,
                candidates,
            }),
        ).toHaveLength(2);
        expect(candidates).toEqual(["car", "dog"]);
    });
});
