import { describe, expect, it } from "vitest";
import { assertLimit } from "./limit.util.js";

describe("assertLimit", () => {
    it("accepts positive integers and Infinity only", () => {
        const check = (value: number) => () =>
            assertLimit({ functionName: "f", argument: "size", value });

        expect(check(1)).not.toThrow();
        expect(check(Infinity)).not.toThrow();
        expect(check(-Infinity)).toThrow(
            "f: size must be a positive integer or Infinity, received -Infinity",
        );
    });
});
