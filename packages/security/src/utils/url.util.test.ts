import { describe, expect, it } from "vitest";
import { findUrlSecretRanges } from "./url.util.js";

describe("findUrlSecretRanges", () => {
    it("finds ranges left to right without overlaps", () => {
        expect(findUrlSecretRanges("//u:pw@h/a?sig=xy&n=1")).toEqual([
            { start: 4, end: 6 },
            { start: 15, end: 17 },
        ]);
        expect(findUrlSecretRanges("/a?n=1")).toEqual([]);
    });
});
