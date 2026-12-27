import { describe, expect, it } from "vitest";
import { removeVariationSelectors } from "./emoji-key.util.js";

describe("removeVariationSelectors", () => {
    it("drops every U+FE0F", () => {
        expect(removeVariationSelectors("\u2764\uFE0F")).toBe("\u2764");
        expect(removeVariationSelectors("1\uFE0F\u20E3")).toBe("1\u20E3");
        expect(removeVariationSelectors("a")).toBe("a");
    });
});
