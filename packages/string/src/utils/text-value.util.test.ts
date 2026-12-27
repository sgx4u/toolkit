import { describe, expect, it } from "vitest";
import { safeString } from "./text-value.util.js";

describe("text value", () => {
    it("converts values without throwing", () => {
        expect(safeString(1)).toBe("1");
        expect(safeString(Symbol("x"))).toBe("Symbol(x)");
        expect(
            safeString({
                toString() {
                    throw new Error("no");
                },
            }),
        ).toBe("undefined");
    });
});
