import { describe, expect, it } from "vitest";
import { isTrainCase } from "./is-train-case.js";

describe("isTrainCase", () => {
    it("matches every example", () => {
        expect(isTrainCase("Xml-Http-Request")).toBe(true);
        expect(isTrainCase("foo-bar")).toBe(false);
        expect(isTrainCase("User-ID")).toBe(true);
    });

    it("accepts the train-case conversion", () => {
        expect(isTrainCase("Foo")).toBe(true);
        expect(isTrainCase("Vue3-App")).toBe(true);
        expect(isTrainCase("")).toBe(false);
    });

    it("handles emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(isTrainCase("👨‍👩‍👧")).toBe(true);
        expect(isTrainCase("e\u0301")).toBe(false);
        expect(isTrainCase("Foo\r\nBar")).toBe(false);
        expect(isTrainCase("\uD800A")).toBe(false);
        expect(isTrainCase("مرحبا")).toBe(true);
        expect(isTrainCase("你好")).toBe(true);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "A-".repeat(50_000);
        const started = Date.now();
        expect(isTrainCase(hostile)).toBe(false);
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it("judges each word on its own", () => {
        expect(isTrainCase("Utf8-Part-2")).toBe(true);
    });

    it.each([
        "K8S-Namespace",
        "I18N-Path",
        "B2B-Api-Url",
        "E2E-Tests",
        "3D-Model",
        "Log4j",
        "X86-64",
        "Md5-Hash",
        "Utf8",
        "H1-Title",
        "B2B",
        "K8S",
        "S3-Bucket",
        "Oauth2-Token",
        "Ipv4-Address",
        "EC2-Region",
        "Sha256",
        "A11Y-Mode",
    ])("accepts the name %s", (name) => {
        expect(isTrainCase(name)).toBe(true);
    });

    it.each(["k8s-Namespace", "b2b-Url", "E2E--Tests", "h1-Title", "x86-64"])(
        "rejects the name %s",
        (name) => {
            expect(isTrainCase(name)).toBe(false);
        },
    );
});
