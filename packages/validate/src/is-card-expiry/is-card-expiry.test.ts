import { describe, expect, it } from "vitest";
import { isCardExpiry } from "./is-card-expiry.js";

const december2026 = new Date(2026, 11, 22);

describe("isCardExpiry", () => {
    it("matches every documented example", () => {
        expect(isCardExpiry({ text: "12/28", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "1/28", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "12 / 2028", now: december2026 })).toBe(
            true,
        );
        expect(isCardExpiry({ text: "11-26", now: december2026 })).toBe(false);
        expect(isCardExpiry("13/28")).toBe(false);
    });

    it("accepts the named forms, spaces around the separator and a hyphen", () => {
        expect(isCardExpiry({ text: "12/28", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "12/2028", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "1/28", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "12 /28", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "12/ 28", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "12-28", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "01/28", now: december2026 })).toBe(true);
    });

    it("stays valid through the expiry month and rejects a later year limit", () => {
        expect(isCardExpiry({ text: "12/26", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "11/26", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12/46", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "01/47", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12/2046", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "12/2047", now: december2026 })).toBe(
            false,
        );
    });

    it("reads a one-digit month with a four-digit year", () => {
        expect(isCardExpiry({ text: "1/2028", now: december2026 })).toBe(true);
        expect(isCardExpiry({ text: "1/2026", now: december2026 })).toBe(false);
    });

    it("rejects compact, mixed and otherwise unused shapes", () => {
        expect(isCardExpiry({ text: "1228", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12/028", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12/8", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "00/28", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12/28/01", now: december2026 })).toBe(
            false,
        );
        expect(isCardExpiry({ text: " 12/28", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12/28 ", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12/", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12 /", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "123/28", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12x28", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "", now: december2026 })).toBe(false);
        expect(isCardExpiry({ text: "12/28", now: new Date(Number.NaN) })).toBe(
            false,
        );
    });

    it("uses the current local month when now is omitted", () => {
        const current = new Date();
        const month = String(current.getMonth() + 1).padStart(2, "0");
        const year = String(current.getFullYear() % 100).padStart(2, "0");
        expect(isCardExpiry(`${month}/${year}`)).toBe(true);
        expect(isCardExpiry({ text: `${month}/${year}` })).toBe(true);
    });

    it("agrees with a month-by-month comparison for nearby years", () => {
        for (let year = 2020; year <= 2050; year += 1) {
            for (let month = 1; month <= 12; month += 1) {
                const text = `${String(month).padStart(2, "0")}/${year}`;
                const expected =
                    year <= 2046 &&
                    (year > 2026 || (year === 2026 && month >= 12));
                expect(isCardExpiry({ text, now: december2026 })).toBe(
                    expected,
                );
            }
        }
    });
});
