import { describe, expect, it } from "vitest";
import { isIdPrefix } from "./prefix.util.js";

describe("isIdPrefix", () => {
    it("takes single underscores between letters and digits", () => {
        expect(["a", "a_1_B", "_", "a__b"].map(isIdPrefix)).toEqual([
            true,
            true,
            false,
            false,
        ]);
    });
});
