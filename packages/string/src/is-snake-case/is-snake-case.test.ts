import { describe, expect, it } from "vitest";
import { isSnakeCase } from "./is-snake-case.js";

describe("isSnakeCase", () => {
    it("matches every example", () => {
        expect(isSnakeCase("foo_bar")).toBe(true);
        expect(isSnakeCase("fooBar")).toBe(false);
        expect(isSnakeCase("sha256")).toBe(true);
    });

    it("accepts the snake-case conversion", () => {
        expect(isSnakeCase("v_1_2")).toBe(true);
        expect(isSnakeCase("foo")).toBe(true);
        expect(isSnakeCase("user_id2")).toBe(true);
        expect(isSnakeCase("")).toBe(false);
    });

    it("judges each word on its own", () => {
        expect(isSnakeCase("md5_hash")).toBe(true);
        expect(isSnakeCase("sha256_hash_1")).toBe(true);
        expect(isSnakeCase("utf8_part_2")).toBe(true);
        expect(isSnakeCase("oauth2_token")).toBe(true);
        expect(isSnakeCase("md_5_hash")).toBe(true);
        expect(isSnakeCase("md5__hash")).toBe(false);
        expect(isSnakeCase("_md5")).toBe(false);
        expect(isSnakeCase("md5_")).toBe(false);
        expect(isSnakeCase("md5_Hash")).toBe(false);
    });

    it("handles emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(isSnakeCase("👨‍👩‍👧")).toBe(true);
        expect(isSnakeCase("e\u0301")).toBe(true);
        expect(isSnakeCase("foo\r\nbar")).toBe(false);
        expect(isSnakeCase("\uD800a")).toBe(false);
        expect(isSnakeCase("مرحبا")).toBe(true);
        expect(isSnakeCase("你好")).toBe(true);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a_".repeat(50_000);
        const started = Date.now();
        expect(isSnakeCase(hostile)).toBe(false);
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it.each([
        "k8s_namespace",
        "i18n_path",
        "b2b_api_url",
        "e2e_tests",
        "3d_model",
        "log4j",
        "x86_64",
        "md5_hash",
        "utf8",
        "h1_title",
        "b2b",
        "k8s",
        "s3_bucket",
        "oauth2_token",
        "ipv4_address",
        "ec2_region",
        "sha256",
        "a11y_mode",
    ])("accepts the name %s", (name) => {
        expect(isSnakeCase(name)).toBe(true);
    });

    it.each(["K8S_namespace", "b2B_url", "e2e__tests", "Md5_hash", "x86-64"])(
        "rejects the name %s",
        (name) => {
            expect(isSnakeCase(name)).toBe(false);
        },
    );
});
