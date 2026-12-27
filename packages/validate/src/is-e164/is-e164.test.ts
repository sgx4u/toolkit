import { describe, expect, it } from "vitest";
import { isE164 } from "./is-e164.js";

describe("isE164", () => {
    it("accepts a plus sign and 7 to 15 digits", () => {
        expect(isE164("+14155552671")).toBe(true);
        expect(isE164("+1234567")).toBe(true);
        expect(isE164("+123456789012345")).toBe(true);
    });

    it("rejects a missing plus sign, a leading zero and a wrong length", () => {
        expect(isE164("14155552671")).toBe(false);
        expect(isE164("+01234567")).toBe(false);
        expect(isE164("+123456")).toBe(false);
        expect(isE164("+1234567890123456")).toBe(false);
    });

    it("rejects spaces, punctuation and empty text", () => {
        expect(isE164("+1 415 555 2671")).toBe(false);
        expect(isE164("+1-415-555-2671")).toBe(false);
        expect(isE164("+")).toBe(false);
        expect(isE164("")).toBe(false);
    });
});
