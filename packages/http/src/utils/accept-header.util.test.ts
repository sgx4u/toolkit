import { describe, expect, it } from "vitest";
import { readAcceptEntries, readSpecificity } from "./accept-header.util.js";

describe("readAcceptEntries", () => {
    it("keeps q=0 and leaves out bad ranges and qualities", () => {
        expect(
            readAcceptEntries("a/b;q=0, */b, a/b/c, x, a/c;q=2, a/d;q=.5, *"),
        ).toEqual([
            { mediaType: "a/b", quality: 0, parameters: {} },
            { mediaType: "a/d", quality: 0.5, parameters: {} },
            { mediaType: "*/*", quality: 1, parameters: {} },
        ]);
    });

    it("ranks how exact a range is", () => {
        expect(["*/*", "a/*", "a/b"].map(readSpecificity)).toEqual([0, 1, 2]);
    });
});
