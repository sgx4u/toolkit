import { describe, expect, it } from "vitest";
import { formatObjectPath } from "./format-object-path.js";

describe("formatObjectPath", () => {
    it("writes segments as text", () => {
        expect(formatObjectPath(["a", "b", 0, "c"])).toBe("a.b[0].c");
        expect(formatObjectPath([0, 1])).toBe("[0][1]");
        expect(formatObjectPath([])).toBe("");
    });

    it("writes an empty segment and one with a dot as they are", () => {
        expect(formatObjectPath(["a", "", "b"])).toBe("a..b");
        expect(formatObjectPath(["a", "x.y"])).toBe("a.x.y");
    });
});
