import { describe, expect, it } from "vitest";
import { compactId, stripIdPrefix } from "./id-compact.util.js";

describe("id compact helpers", () => {
    it("strips separators, upper-cases and drops a prefix", () => {
        expect(compactId("aappv 8261k", " -")).toBe("AAPPV8261K");
        expect(compactId("１２３", "")).toBe("123");
        expect(stripIdPrefix("CHE123", ["CHE"])).toBe("123");
        expect(stripIdPrefix("123", ["CHE"])).toBe("123");
        expect(stripIdPrefix("123", undefined)).toBe("123");
    });
});
