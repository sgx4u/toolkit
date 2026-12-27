import { describe, expect, it } from "vitest";
import { maskCreditCard } from "./mask-credit-card.js";

describe("maskCreditCard", () => {
    it("keeps the last digits and the separators", () => {
        expect(maskCreditCard("4242 4242 4242 4242")).toBe(
            "**** **** **** 4242",
        );
        expect(maskCreditCard("4111 1111 1111 1111")).toBe(
            "**** **** **** 1111",
        );
        expect(maskCreditCard("no digits")).toBeUndefined();
        expect(maskCreditCard("")).toBeUndefined();
        expect(maskCreditCard("👨‍👩‍👧")).toBeUndefined();
        expect(maskCreditCard("e\u0301")).toBeUndefined();
        expect(maskCreditCard("مرحبا")).toBeUndefined();
        expect(maskCreditCard("你好")).toBeUndefined();
        expect(maskCreditCard("12-34")).toBe("**-**");
        expect(maskCreditCard("4111")).toBe("****");
        expect(maskCreditCard("1234-5678")).toBe("****-5678");
        expect(maskCreditCard("4\u03012\u200d42 4242 4242 4242")).toBe(
            "**** **** **** 4242",
        );
        expect(maskCreditCard("a\r\n4242")).toBe("a\r\n****");
        expect(maskCreditCard("\uD8004242")).toBe("\uD800****");
        expect(maskCreditCard("١٢٣٤٥")).toBe("*٢٣٤٥");
    });

    it("reads the options", () => {
        expect(maskCreditCard({ text: "4242 4242", maskCharacter: "" })).toBe(
            "**** 4242",
        );
        expect(maskCreditCard({ text: "4242 4242", maskCharacter: "#" })).toBe(
            "#### 4242",
        );
        expect(maskCreditCard({ text: "42424242", unmaskedEndLength: 0 })).toBe(
            "********",
        );
    });

    it("clamps a negative, fractional or NaN visible length", () => {
        expect(
            maskCreditCard({ text: "42424242", unmaskedEndLength: -1 }),
        ).toBe("********");
        expect(
            maskCreditCard({ text: "42424242", unmaskedEndLength: 4.9 }),
        ).toBe("****4242");
        expect(
            maskCreditCard({
                text: "42424242",
                unmaskedEndLength: Number.NaN,
            }),
        ).toBe("********");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "4242 4242 4242 4242" });
        expect(maskCreditCard(input)).toBe("**** **** **** 4242");
        expect(input).toEqual({ text: "4242 4242 4242 4242" });
    });

    it("finishes a long input quickly", () => {
        const text = "4".repeat(100_000);
        const started = Date.now();
        expect(maskCreditCard(text)?.endsWith("4444")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("masks a long text without cutting it", () => {
        const masked = maskCreditCard("1".repeat(1_000_010));
        expect(masked?.length).toBe(1_000_010);
        expect(masked?.endsWith("*1111")).toBe(true);
    });
});
