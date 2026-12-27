import { describe, expect, it } from "vitest";
import { isPort } from "./is-port.js";

describe("isPort", () => {
    it("matches every documented example", () => {
        expect(isPort("0")).toBe(true);
        expect(isPort("65535")).toBe(true);
        expect(isPort("65536")).toBe(false);
        expect(isPort("08")).toBe(false);
    });

    it("rejects spaces, signs and extra digits", () => {
        expect(isPort(" 80")).toBe(false);
        expect(isPort("+80")).toBe(false);
        expect(isPort("-1")).toBe(false);
        expect(isPort("655350")).toBe(false);
        expect(isPort("443")).toBe(true);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isPort("")).toBe(false);
        expect(isPort("👨‍👩‍👧")).toBe(false);
        expect(isPort("e\u0301")).toBe(false);
        expect(isPort("مرحبا")).toBe(false);
        expect(isPort("你好")).toBe(false);
        expect(isPort("80\r\n")).toBe(false);
        expect(isPort("\uD800")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isPort("1".repeat(100_000))).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
