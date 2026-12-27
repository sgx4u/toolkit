import { describe, expect, it } from "vitest";
import { isKebabCase } from "./is-kebab-case.js";

describe("isKebabCase", () => {
    it("matches every example", () => {
        expect(isKebabCase("xml-http-request")).toBe(true);
        expect(isKebabCase("fooBar")).toBe(false);
        expect(isKebabCase("foo")).toBe(true);
    });

    it("accepts the kebab-case conversion", () => {
        expect(isKebabCase("h1")).toBe(true);
        expect(isKebabCase("h-1")).toBe(true);
        expect(isKebabCase("")).toBe(false);
    });

    it("judges each word on its own", () => {
        expect(isKebabCase("md5-hash")).toBe(true);
        expect(isKebabCase("sha256-hash-1")).toBe(true);
        expect(isKebabCase("utf8-part-2")).toBe(true);
        expect(isKebabCase("oauth2-token")).toBe(true);
        expect(isKebabCase("md-5-hash")).toBe(true);
        expect(isKebabCase("md5--hash")).toBe(false);
        expect(isKebabCase("-md5")).toBe(false);
        expect(isKebabCase("md5-")).toBe(false);
        expect(isKebabCase("md5-Hash")).toBe(false);
    });

    it("handles emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(isKebabCase("👨‍👩‍👧")).toBe(true);
        expect(isKebabCase("e\u0301")).toBe(true);
        expect(isKebabCase("foo\r\nbar")).toBe(false);
        expect(isKebabCase("\uD800a")).toBe(false);
        expect(isKebabCase("مرحبا")).toBe(true);
        expect(isKebabCase("你好")).toBe(true);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(isKebabCase(hostile)).toBe(false);
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it.each([
        "k8s-namespace",
        "i18n-path",
        "b2b-api-url",
        "e2e-tests",
        "3d-model",
        "log4j",
        "x86-64",
        "md5-hash",
        "utf8",
        "h1-title",
        "b2b",
        "k8s",
        "s3-bucket",
        "oauth2-token",
        "ipv4-address",
        "ec2-region",
        "sha256",
        "a11y-mode",
    ])("accepts the name %s", (name) => {
        expect(isKebabCase(name)).toBe(true);
    });

    it.each(["K8S-namespace", "b2B-url", "e2e--tests", "H1-title", "x86_64"])(
        "rejects the name %s",
        (name) => {
            expect(isKebabCase(name)).toBe(false);
        },
    );
});
