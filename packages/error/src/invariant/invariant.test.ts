import { describe, expect, it } from "vitest";
import { invariant } from "./invariant.js";

describe("invariant", () => {
    it("passes a truthy condition and narrows", () => {
        const port = 8080 as number | undefined;
        invariant(port !== undefined, "PORT is not set");
        expect(port.toFixed(0)).toBe("8080");
    });

    it.each([false, 0, "", null, undefined, Number.NaN])(
        "throws on %o",
        (value) => {
            expect(() => invariant(value, "nope")).toThrow(new Error("nope"));
        },
    );
});
