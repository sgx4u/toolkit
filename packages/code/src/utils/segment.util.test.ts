import { describe, expect, it } from "vitest";
import { splitSegments } from "./segment.util.js";

describe("splitSegments", () => {
    it("keeps every character", () => {
        const segmenter = new Intl.Segmenter("en", { granularity: "word" });

        expect(splitSegments("a, b", segmenter)).toEqual(["a", ",", " ", "b"]);
        expect(splitSegments("", segmenter)).toEqual([]);
    });
});
