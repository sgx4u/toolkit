import { describe, expect, it } from "vitest";
import { toSingleLine } from "./single-line.util.js";

describe("toSingleLine", () => {
    it("joins lines and drops control characters", () => {
        expect(toSingleLine(" a\r\n b\u0000\tc ")).toBe("a b c");
        expect(toSingleLine("")).toBe("");
    });
});
