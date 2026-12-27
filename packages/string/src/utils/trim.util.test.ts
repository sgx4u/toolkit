import { describe, expect, it } from "vitest";
import { trimUnits } from "./trim.util.js";

describe("trimUnits", () => {
    it("trims whitespace graphemes from the chosen ends", () => {
        expect(trimUnits("  a  ", undefined, true, true)).toBe("a");
        expect(trimUnits("  a  ", undefined, true, false)).toBe("a  ");
        expect(trimUnits("  a  ", undefined, false, true)).toBe("  a");
        expect(trimUnits("\u00A0a\u00A0", undefined, true, true)).toBe("a");
        expect(trimUnits("\r\na\r\n", undefined, true, true)).toBe("a");
    });

    it("trims custom graphemes", () => {
        expect(trimUnits("xxhelloxx", "x", true, true)).toBe("hello");
        expect(trimUnits("e\u0301x", "x", true, true)).toBe("e\u0301");
        expect(trimUnits("aaa", "a", true, true)).toBe("");
    });
});
