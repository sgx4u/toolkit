import { describe, expect, it } from "vitest";
import { isLowerCase } from "./is-lower-case.js";

describe("isLowerCase", () => {
    it("matches every example", () => {
        expect(isLowerCase("abc")).toBe(true);
        expect(isLowerCase("ABC")).toBe(false);
        expect(isLowerCase("123")).toBe(false);
    });

    it("requires a cased letter that is already lower", () => {
        expect(isLowerCase("abc123")).toBe(true);
        expect(isLowerCase("")).toBe(false);
    });

    it("handles emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(isLowerCase("👨‍👩‍👧")).toBe(false);
        expect(isLowerCase("e\u0301")).toBe(true);
        expect(isLowerCase("a\r\nb")).toBe(true);
        expect(isLowerCase("\uD800a")).toBe(true);
        expect(isLowerCase("مرحبا")).toBe(false);
        expect(isLowerCase("你好")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a".repeat(100_000);
        const started = Date.now();
        expect(isLowerCase(hostile)).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        "k8s_namespace",
        "i18n_path",
        "b2b",
        "e2e_tests",
        "3d_model",
        "log4j",
        "x86_64",
        "md5_hash",
        "utf8",
        "h1-title",
        "k8s",
        "s3_bucket",
        "oauth2",
        "ipv4",
        "sha256",
    ])("accepts the name %s", (name) => {
        expect(isLowerCase(name)).toBe(true);
    });

    it.each(["K8S", "B2b", "404"])("rejects the name %s", (name) => {
        expect(isLowerCase(name)).toBe(false);
    });
});
