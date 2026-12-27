import { describe, expect, it } from "vitest";
import { isEmail } from "./is-email.js";

describe("isEmail", () => {
    it("accepts a plain address", () => {
        expect(isEmail("user@example.com")).toBe(true);
        expect(isEmail("user.name+tag@example.co.uk")).toBe(true);
        expect(isEmail("o'brien@example.com")).toBe(true);
        expect(isEmail("USER@EXAMPLE.COM")).toBe(true);
    });

    it("rejects a domain without a top-level label of letters", () => {
        expect(isEmail("user@localhost")).toBe(false);
        expect(isEmail("user@example.c")).toBe(false);
        expect(isEmail("user@example.123")).toBe(false);
        expect(isEmail("user@[127.0.0.1]")).toBe(false);
    });

    it("rejects an international address", () => {
        expect(isEmail("user@münchen.de")).toBe(false);
        expect(isEmail("üser@example.com")).toBe(false);
    });

    it("rejects dots and quotes the rules do not allow", () => {
        expect(isEmail(".user@example.com")).toBe(false);
        expect(isEmail("user.@example.com")).toBe(false);
        expect(isEmail("us..er@example.com")).toBe(false);
        expect(isEmail('"user"@example.com')).toBe(false);
        expect(isEmail("user'@example.com")).toBe(false);
    });

    it("rejects a display name, spaces and missing parts", () => {
        expect(isEmail("Ada <ada@example.com>")).toBe(false);
        expect(isEmail(" user@example.com")).toBe(false);
        expect(isEmail("user@example.com\n")).toBe(false);
        expect(isEmail("user@@example.com")).toBe(false);
        expect(isEmail("@example.com")).toBe(false);
        expect(isEmail("user@")).toBe(false);
        expect(isEmail("")).toBe(false);
    });

    it("answers long hostile text quickly", () => {
        const start = performance.now();
        expect(isEmail(`${"a.".repeat(50_000)}@`)).toBe(false);
        expect(isEmail(`a@${"a-".repeat(50_000)}`)).toBe(false);
        expect(performance.now() - start).toBeLessThan(2000);
    });
});
