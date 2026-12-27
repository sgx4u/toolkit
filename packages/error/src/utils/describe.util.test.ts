import { describe, expect, it } from "vitest";
import { describeValue } from "./describe.util.js";

describe("describeValue", () => {
    it("writes a value as short text", () => {
        expect(describeValue({ id: 1 })).toBe('{"id":1}');
        expect(describeValue("x")).toBe("x");
    });
});
