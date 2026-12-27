import { describe, expect, it } from "vitest";
import { formatIban } from "./format-iban.js";

describe("formatIban", () => {
    it("groups letters and digits into fours", () => {
        expect(formatIban("GB82WEST12345698765432")).toBe(
            "GB82 WEST 1234 5698 7654 32",
        );
        expect(formatIban("gb82 west 1234 5698 7654 32")).toBe(
            "GB82 WEST 1234 5698 7654 32",
        );
        expect(formatIban("e\u0301")).toBe("E");
    });

    it("returns undefined when nothing alphanumeric remains", () => {
        expect(formatIban("")).toBeUndefined();
        expect(formatIban("👨‍👩‍👧")).toBeUndefined();
        expect(formatIban("مرحبا")).toBeUndefined();
        expect(formatIban("\uD800")).toBeUndefined();
        expect(formatIban("a\r\nb")).toBe("AB");
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(formatIban("-".repeat(100_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
