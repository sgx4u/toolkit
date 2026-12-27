import { describe, expect, it } from "vitest";
import { isConstantCase } from "./is-constant-case.js";

describe("isConstantCase", () => {
    it("matches every example", () => {
        expect(isConstantCase("FOO_BAR")).toBe(true);
        expect(isConstantCase("foo_bar")).toBe(false);
        expect(isConstantCase("SHA256")).toBe(true);
    });

    it("accepts the constant-case conversion", () => {
        expect(isConstantCase("FOO")).toBe(true);
        expect(isConstantCase("HTTP2_PORT")).toBe(true);
        expect(isConstantCase("")).toBe(false);
    });

    it("handles emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(isConstantCase("👨‍👩‍👧")).toBe(true);
        expect(isConstantCase("e\u0301")).toBe(false);
        expect(isConstantCase("FOO\r\nBAR")).toBe(false);
        expect(isConstantCase("\uD800A")).toBe(false);
        expect(isConstantCase("مرحبا")).toBe(true);
        expect(isConstantCase("你好")).toBe(true);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "A_".repeat(50_000);
        const started = Date.now();
        expect(isConstantCase(hostile)).toBe(false);
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it("judges each word on its own", () => {
        expect(isConstantCase("MD5_HASH_V2")).toBe(true);
    });

    it.each([
        "K8S_NAMESPACE",
        "I18N_PATH",
        "B2B_API_URL",
        "E2E_TESTS",
        "3D_MODEL",
        "LOG4J",
        "X86_64",
        "MD5_HASH",
        "UTF8",
        "H1_TITLE",
        "B2B",
        "K8S",
        "S3_BUCKET",
        "OAUTH2_TOKEN",
        "IPV4_ADDRESS",
        "EC2_REGION",
        "SHA256",
        "A11Y_MODE",
    ])("accepts the name %s", (name) => {
        expect(isConstantCase(name)).toBe(true);
    });

    it.each([
        "k8s_namespace",
        "K8s_NAMESPACE",
        "B2b",
        "E2E__TESTS",
        "_3D",
        "3D_",
    ])("rejects the name %s", (name) => {
        expect(isConstantCase(name)).toBe(false);
    });
});
