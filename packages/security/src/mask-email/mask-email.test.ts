import { describe, expect, it } from "vitest";
import { maskEmail } from "./mask-email.js";

describe("maskEmail", () => {
    it("masks the local part", () => {
        expect(maskEmail("jane@example.com")).toBe("j***@example.com");
        expect(maskEmail("no-at")).toBeUndefined();
        expect(maskEmail("")).toBeUndefined();
        expect(maskEmail("👨‍👩‍👧")).toBeUndefined();
        expect(maskEmail("e\u0301")).toBeUndefined();
        expect(maskEmail("مرحبا")).toBeUndefined();
        expect(maskEmail("你好")).toBeUndefined();
        expect(maskEmail("a\r\n@b.com")).toBe("a*@b.com");
        expect(maskEmail("\uD800@b.com")).toBe("*@b.com");
    });

    it("reads the options", () => {
        expect(maskEmail({ text: "jane@example.com", maskCharacter: "" })).toBe(
            "j***@example.com",
        );
        expect(
            maskEmail({ text: "jo@example.com", unmaskedLocalLength: 2 }),
        ).toBe("**@example.com");
        expect(maskEmail("a@b.co")).toBe("*@b.co");
        expect(
            maskEmail({ text: "jane@example.com", unmaskedDomain: false }),
        ).toBe("j***@*******.***");
        expect(
            maskEmail({
                text: "jane@example.com",
                maskCharacter: "#",
            }),
        ).toBe("j###@example.com");
    });

    it("splits on the last @ and rejects empty parts", () => {
        expect(maskEmail('"a@b"@example.com')).toBe('"****@example.com');
        expect(maskEmail("a@b@c.com")).toBe("a**@c.com");
        for (const input of ["@example.com", "jane@", "@", "a@b@", "@a@"]) {
            expect(maskEmail(input)).toBeUndefined();
            expect(maskEmail({ text: input })).toBeUndefined();
        }
    });

    it("clamps a negative, fractional or NaN visible length", () => {
        expect(
            maskEmail({ text: "jane@example.com", unmaskedLocalLength: -1 }),
        ).toBe("****@example.com");
        expect(
            maskEmail({ text: "jane@example.com", unmaskedLocalLength: 1.9 }),
        ).toBe("j***@example.com");
        expect(
            maskEmail({
                text: "jane@example.com",
                unmaskedLocalLength: Number.NaN,
            }),
        ).toBe("****@example.com");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "jane@example.com" });
        expect(maskEmail(input)).toBe("j***@example.com");
        expect(input).toEqual({ text: "jane@example.com" });
    });

    it("finishes a long input quickly", () => {
        const text = `${"a".repeat(100_000)}@example.com`;
        const started = Date.now();
        expect(maskEmail(text)?.startsWith("a")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("masks a long address without cutting it", () => {
        const masked = maskEmail("a".repeat(1_000_010) + "@example.com");
        expect(masked?.length).toBe(1_000_010 + 12);
        expect(masked?.endsWith("*@example.com")).toBe(true);
    });
});
