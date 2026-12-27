import { describe, expect, it } from "vitest";
import { formatS3ObjectUrl } from "./format-s3-object-url.js";

const endpoint = "https://s3.eu-west-1.amazonaws.com";
const bucket = "my-files";

describe("formatS3ObjectUrl", () => {
    it.each([
        [{ key: "a b/c#1+2.png" }, `${endpoint}/my-files/a%20b/c%231%2B2.png`],
        [
            { key: "a.png", addressing: "virtual-host" as const },
            "https://my-files.s3.eu-west-1.amazonaws.com/a.png",
        ],
        [
            { key: "?%!'()*😀" },
            `${endpoint}/my-files/%3F%25%21%27%28%29%2A%F0%9F%98%80`,
        ],
        [{ key: "/a//b/" }, `${endpoint}/my-files//a//b/`],
        [{ key: "..a/.b" }, `${endpoint}/my-files/..a/.b`],
        [{}, `${endpoint}/my-files`],
        [
            { addressing: "virtual-host" as const },
            "https://my-files.s3.eu-west-1.amazonaws.com/",
        ],
    ])("writes %j", (options, expected) => {
        const url = formatS3ObjectUrl({ endpoint, bucket, ...options });

        expect(url).toBe(expected);
        expect(new URL(url).href).toBe(expected);
    });

    it.each([
        ["http://localhost:9000", "http://localhost:9000/my-files/a"],
        ["http://127.0.0.1:9000/", "http://127.0.0.1:9000/my-files/a"],
        [
            "https://account.r2.cloudflarestorage.com",
            "https://account.r2.cloudflarestorage.com/my-files/a",
        ],
        [
            "https://a.example.com/storage/s3/#x",
            "https://a.example.com/storage/s3/my-files/a",
        ],
    ])("keeps the endpoint %s", (given, expected) => {
        expect(formatS3ObjectUrl({ endpoint: given, bucket, key: "a" })).toBe(
            expected,
        );
    });

    it.each([
        ["bucket", { bucket: undefined as unknown as string }],
        ["bucket", { bucket: "ab" }],
        ["bucket", { bucket: "My-files" }],
        ["bucket", { bucket: "a".repeat(64) }],
        ["bucket", { bucket: "a/b" }],
        ["key", { key: "" }],
        ["key", { key: "a".repeat(1025) }],
        ["key", { key: "a\uDC00" }],
        ["key", { key: "a/../b" }],
        ["key", { key: "." }],
        ["endpoint", { endpoint: "s3.amazonaws.com" }],
        ["endpoint", { endpoint: "s3://bucket" }],
        ["endpoint", { endpoint: `${endpoint}?a=1` }],
        ["endpoint", { endpoint: "https://a:b@example.com" }],
        [
            "addressing",
            {
                endpoint: "http://127.0.0.1:9000",
                addressing: "virtual-host" as const,
            },
        ],
        [
            "addressing",
            {
                endpoint: "http://[::1]:9000",
                addressing: "virtual-host" as const,
            },
        ],
    ])("refuses a wrong %s: %j", (name, wrong) => {
        const call = () =>
            formatS3ObjectUrl({ endpoint, bucket, key: "a", ...wrong });

        expect(call).toThrow(RangeError);
        expect(call).toThrow(`formatS3ObjectUrl: ${name} must be `);
    });
});
