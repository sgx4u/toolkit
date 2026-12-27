import { describe, expect, it } from "vitest";
import { assertNever } from "./assert-never.js";

describe("assertNever", () => {
    it("throws with the value or the message", () => {
        expect(() => assertNever("triangle" as never)).toThrow(
            "Unexpected value: triangle",
        );
        expect(() => assertNever({ kind: "x" } as never)).toThrow(
            'Unexpected value: {"kind":"x"}',
        );
        expect(() => assertNever(undefined as never, "Unknown shape")).toThrow(
            "Unknown shape",
        );
    });

    it("refuses a missed case at compile time", () => {
        const countCorners = (shape: "circle" | "square"): number => {
            if (shape === "circle") return 0;
            // @ts-expect-error The case "square" is missed.
            return assertNever(shape);
        };
        expect(countCorners("circle")).toBe(0);
        expect(() => countCorners("square")).toThrow(
            "Unexpected value: square",
        );
    });
});
