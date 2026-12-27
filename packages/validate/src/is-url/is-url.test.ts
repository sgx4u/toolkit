import { describe, expect, it } from "vitest";
import { isUrl } from "./is-url.js";

describe("isUrl", () => {
    it("accepts a URL of any protocol", () => {
        expect(isUrl("https://example.com/path?x=1#y")).toBe(true);
        expect(isUrl("ftp://example.com")).toBe(true);
        expect(isUrl("mailto:user@example.com")).toBe(true);
        expect(isUrl("http://localhost:3000")).toBe(true);
        expect(isUrl("http://127.0.0.1")).toBe(true);
        expect(isUrl("https://user:secret@example.com")).toBe(true);
    });

    it("ignores spaces around the text", () => {
        expect(isUrl("  https://example.com  ")).toBe(true);
    });

    it("accepts text the URL parser repairs", () => {
        expect(isUrl("http:example.com")).toBe(true);
        expect(isUrl({ text: "http:example.com", requireHttp: true })).toBe(
            false,
        );
    });

    it("rejects text that is not a URL", () => {
        expect(isUrl("example.com")).toBe(false);
        expect(isUrl("https://")).toBe(false);
        expect(isUrl("not a url")).toBe(false);
        expect(isUrl("")).toBe(false);
    });

    it("keeps web addresses when requireHttp is true", () => {
        expect(isUrl({ text: "https://example.com", requireHttp: true })).toBe(
            true,
        );
        expect(
            isUrl({ text: "http://example.co.uk/a", requireHttp: true }),
        ).toBe(true);
        expect(isUrl({ text: "ftp://example.com", requireHttp: true })).toBe(
            false,
        );
        expect(
            isUrl({ text: "http://localhost:3000", requireHttp: true }),
        ).toBe(false);
        expect(isUrl({ text: "http://127.0.0.1", requireHttp: true })).toBe(
            false,
        );
        expect(isUrl({ text: "https://example.com", requireHttp: false })).toBe(
            true,
        );
    });

    it("does not mutate the arguments", () => {
        const input = Object.freeze({ text: "https://example.com" });
        expect(isUrl(input)).toBe(true);
        expect(input).toEqual({ text: "https://example.com" });
    });
});
