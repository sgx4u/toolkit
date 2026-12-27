import { describe, expect, it } from "vitest";
import { createNumericCode } from "./create-numeric-code.js";

describe("createNumericCode", () => {
    it("gives six digits by default", () => {
        expect(createNumericCode()).toMatch(/^\d{6}$/);
    });

    it("gives from 1 to 10000 digits", () => {
        expect(createNumericCode({ length: 1 })).toMatch(/^\d$/);
        expect(createNumericCode({ length: 10_000 })).toMatch(/^\d{10000}$/);
    });

    it("keeps leading zeros", () => {
        expect(
            createNumericCode({
                length: 4,
                random: (byteLength) => new Uint8Array(byteLength),
            }),
        ).toBe("0000");
    });

    it.each([0, 2.5, 10_001])("refuses length %s", (length) => {
        expect(() => createNumericCode({ length })).toThrow(RangeError);
    });
});
