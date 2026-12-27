import { describe, expect, it } from "vitest";
import { isUpperCase } from "./is-upper-case.js";

describe("isUpperCase", () => {
    it("matches every example", () => {
        expect(isUpperCase("ABC")).toBe(true);
        expect(isUpperCase("abc")).toBe(false);
        expect(isUpperCase("123")).toBe(false);
    });

    it("requires a cased letter that is already upper", () => {
        expect(isUpperCase("ABC123")).toBe(true);
        expect(isUpperCase("")).toBe(false);
    });

    it("handles emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(isUpperCase("👨‍👩‍👧")).toBe(false);
        expect(isUpperCase("e\u0301")).toBe(false);
        expect(isUpperCase("A\r\nB")).toBe(true);
        expect(isUpperCase("\uD800A")).toBe(true);
        expect(isUpperCase("مرحبا")).toBe(false);
        expect(isUpperCase("你好")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "A".repeat(100_000);
        const started = Date.now();
        expect(isUpperCase(hostile)).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        "K8S_NAMESPACE",
        "I18N_PATH",
        "B2B",
        "E2E_TESTS",
        "3D_MODEL",
        "LOG4J",
        "X86_64",
        "MD5_HASH",
        "UTF8",
        "H1-TITLE",
        "K8S",
        "S3_BUCKET",
        "OAUTH2",
        "IPV4",
        "SHA256",
    ])("accepts the name %s", (name) => {
        expect(isUpperCase(name)).toBe(true);
    });

    it.each(["k8s", "B2b", "404"])("rejects the name %s", (name) => {
        expect(isUpperCase(name)).toBe(false);
    });
});
