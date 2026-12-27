import { describe, expect, it } from "vitest";
import { dropDiacritics, splitSlugRuns } from "./slug.util.js";

describe("splitSlugRuns", () => {
    it("keeps letter and digit runs", () => {
        expect(splitSlugRuns("hello, world!")).toEqual(["hello", "world"]);
        expect(splitSlugRuns("!!")).toEqual([]);
        expect(splitSlugRuns("नमस्ते")).toEqual(["नमस्ते"]);
    });
});

describe("dropDiacritics", () => {
    it("drops combining marks and returns NFC", () => {
        expect(dropDiacritics("Café")).toBe("Cafe");
        expect(dropDiacritics("e\u0301")).toBe("e");
        expect(dropDiacritics("नमस्ते")).toBe("नमस्ते");
    });
});
