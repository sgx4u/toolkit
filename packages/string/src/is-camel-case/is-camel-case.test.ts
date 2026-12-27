import { describe, expect, it } from "vitest";
import { isCamelCase } from "./is-camel-case.js";

describe("isCamelCase", () => {
    it("matches every example", () => {
        expect(isCamelCase("fooBar")).toBe(true);
        expect(isCamelCase("FooBar")).toBe(false);
        expect(isCamelCase("userID")).toBe(true);
    });

    it("accepts camel case and rejects separators", () => {
        expect(isCamelCase("xmlHttpRequest")).toBe(true);
        expect(isCamelCase("userId")).toBe(true);
        expect(isCamelCase("sha256")).toBe(true);
        expect(isCamelCase("foo_bar")).toBe(false);
        expect(isCamelCase("123")).toBe(false);
        expect(isCamelCase("")).toBe(false);
    });

    it("handles emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(isCamelCase("👨‍👩‍👧")).toBe(false);
        expect(isCamelCase("e\u0301")).toBe(true);
        expect(isCamelCase("foo\r\nbar")).toBe(false);
        expect(isCamelCase("\uD800a")).toBe(false);
        expect(isCamelCase("مرحبا")).toBe(false);
        expect(isCamelCase("你好")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = `a${"-".repeat(99_999)}`;
        const started = Date.now();
        expect(isCamelCase(hostile)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        "k8sNamespace",
        "i18nPath",
        "b2bApiUrl",
        "enableE2E",
        "3dModel",
        "log4j",
        "x8664",
        "md5Hash",
        "utf8",
        "h1Title",
        "b2b",
        "k8s",
        "s3Bucket",
        "oauth2Token",
        "ipv4Address",
        "ec2Region",
        "sha256",
        "a11yMode",
    ])("accepts the name %s", (name) => {
        expect(isCamelCase(name)).toBe(true);
    });

    it.each(["K8sNamespace", "B2B", "H1Title", "3DModel", "404", "md5_hash"])(
        "rejects the name %s",
        (name) => {
            expect(isCamelCase(name)).toBe(false);
        },
    );
});
