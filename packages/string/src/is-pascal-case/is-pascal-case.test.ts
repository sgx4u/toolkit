import { describe, expect, it } from "vitest";
import { isPascalCase } from "./is-pascal-case.js";

describe("isPascalCase", () => {
    it("matches every example", () => {
        expect(isPascalCase("FooBar")).toBe(true);
        expect(isPascalCase("fooBar")).toBe(false);
        expect(isPascalCase("XMLHttpRequest")).toBe(true);
    });

    it("accepts pascal case and rejects a lower first letter", () => {
        expect(isPascalCase("XmlHttpRequest")).toBe(true);
        expect(isPascalCase("Sha256")).toBe(true);
        expect(isPascalCase("Foo-Bar")).toBe(false);
        expect(isPascalCase("")).toBe(false);
    });

    it("handles emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(isPascalCase("👨‍👩‍👧")).toBe(false);
        expect(isPascalCase("e\u0301")).toBe(false);
        expect(isPascalCase("Foo\r\nBar")).toBe(false);
        expect(isPascalCase("\uD800A")).toBe(false);
        expect(isPascalCase("مرحبا")).toBe(false);
        expect(isPascalCase("你好")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = `A${"-".repeat(99_999)}`;
        const started = Date.now();
        expect(isPascalCase(hostile)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        "K8SNamespace",
        "I18NPath",
        "B2BApiUrl",
        "EnableE2E",
        "3DModel",
        "Log4J",
        "X8664",
        "Md5Hash",
        "Utf8",
        "H1Title",
        "B2B",
        "K8S",
        "S3Bucket",
        "OAuth2Token",
        "IPv4Address",
        "EC2Region",
        "Sha256",
        "A11yMode",
    ])("accepts the name %s", (name) => {
        expect(isPascalCase(name)).toBe(true);
    });

    it.each(["k8sNamespace", "b2b", "h1Title", "3dModel", "404", "Md5_Hash"])(
        "rejects the name %s",
        (name) => {
            expect(isPascalCase(name)).toBe(false);
        },
    );
});
