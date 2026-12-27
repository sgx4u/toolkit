import { describe, expect, it } from "vitest";
import { createRecoveryCodes } from "./create-recovery-codes.js";

describe("createRecoveryCodes", () => {
    it("gives 10 different codes of two groups", () => {
        const codes = createRecoveryCodes();

        expect(new Set(codes).size).toBe(10);
        for (const code of codes)
            expect(code).toMatch(/^[a-z2-7]{5}-[a-z2-7]{5}$/);
    });

    it("gives the count asked for", () => {
        expect(createRecoveryCodes(1)).toHaveLength(1);
        expect(createRecoveryCodes(100)).toHaveLength(100);
    });

    it.each([0, -1, 2.5, 101, Number.NaN])("throws for %d", (count) => {
        expect(() => createRecoveryCodes(count)).toThrow(
            /^createRecoveryCodes: count/,
        );
    });
});
