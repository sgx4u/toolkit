import { describe, expect, it } from "vitest";
import { isDataUri } from "./is-data-uri.js";

describe("isDataUri", () => {
    it("matches every documented example", () => {
        expect(isDataUri("data:text/plain,hi")).toBe(true);
        expect(isDataUri("data:text/plain;base64,SGVsbG8=")).toBe(true);
        expect(isDataUri("data:,")).toBe(true);
        expect(isDataUri("https://x")).toBe(false);
    });

    it.each([
        { text: "data:text/plain", expected: false },
        { text: "data:notamime,abc", expected: false },
        { text: "data:text/plain;base64;charset=utf-8,YQ==", expected: false },
        { text: "data:text/plain;charset,abc", expected: false },
        { text: "data:text/plain;base64,YQ==", expected: true },
        { text: "data:text/plain;base64,Y===", expected: false },
        { text: "data:;charset=utf-8,abc", expected: true },
        { text: "data:;base64,YQ==", expected: true },
        { text: "data:;base64,YQ", expected: false },
        { text: "data:text/plain;charset=utf-8,abc", expected: true },
        { text: "data:,abc", expected: true },
        { text: 'data:text/plain;name="a;b,c",x', expected: true },
        { text: "data:text/plain;base64;x=1,a", expected: false },
        { text: "data:nope", expected: false },
        { text: "DATA:text/plain,hi", expected: true },
        { text: 'data:text/plain;name="unterminated,x', expected: false },
        { text: "http://example.com", expected: false },
        { text: "data:text/plain;,abc", expected: false },
        { text: "data:text/plain;name=,abc", expected: false },
        { text: "data:text/plain;name=ok,abc", expected: true },
    ])("returns $expected for $text", ({ text, expected }) => {
        expect(isDataUri(text)).toBe(expected);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isDataUri("")).toBe(false);
        expect(isDataUri("👨‍👩‍👧")).toBe(false);
        expect(isDataUri("e\u0301")).toBe(false);
        expect(isDataUri("مرحبا")).toBe(false);
        expect(isDataUri("你好")).toBe(false);
        expect(isDataUri("data:text/plain,hi\r\n")).toBe(true);
        expect(isDataUri("\uD800")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isDataUri(`data:text/plain,${"a".repeat(100_000)}`)).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
