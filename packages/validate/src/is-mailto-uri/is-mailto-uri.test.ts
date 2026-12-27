import { describe, expect, it } from "vitest";
import { isMailtoUri } from "./is-mailto-uri.js";

describe("isMailtoUri", () => {
    it("requires an address", () => {
        expect(isMailtoUri("mailto:a@b.co")).toBe(true);
        expect(isMailtoUri("mailto:ada@example.com")).toBe(true);
        expect(isMailtoUri("MAILTO:a@b.co")).toBe(true);
        expect(isMailtoUri("mailto:")).toBe(false);
        expect(isMailtoUri("ada@example.com")).toBe(false);
        expect(isMailtoUri("mailto:a@b.com?subject=hi")).toBe(true);
        expect(isMailtoUri("mailto:a@b.com#frag")).toBe(true);
        expect(isMailtoUri("mailto:%E0%A4%A@b.com")).toBe(false);
        expect(isMailtoUri("mailto: a@b.co")).toBe(false);
        expect(isMailtoUri("mailto:a@b.co,%20c@d.org")).toBe(false);
        expect(isMailtoUri("mailto:a@b.co,c@d.org")).toBe(true);
        expect(isMailtoUri("mailto:a@b.com?x=1#y")).toBe(true);
        expect(isMailtoUri("mailto:a@b.com#y?x=1")).toBe(true);
    });

    it.each([
        { input: "", expected: false },
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isMailtoUri(input)).toBe(expected);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isMailtoUri(`mailto:${"a".repeat(100_000)}`)).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });

    it("checks each address with isEmail", () => {
        expect(isMailtoUri("mailto:user@m%C3%BCnchen.de")).toBe(false);
        expect(isMailtoUri("mailto:ada@example.com,user@localhost")).toBe(
            false,
        );
    });
});
