import { describe, expect, it } from "vitest";
import { parseSetCookieHeader } from "../parse-set-cookie-header/parse-set-cookie-header.js";
import { formatSetCookieHeader } from "./format-set-cookie-header.js";
import type { FormatSetCookieHeaderArgumentsType } from "./format-set-cookie-header.type.js";

describe("formatSetCookieHeader", () => {
    it("writes every attribute so it reads back", () => {
        const cookie = Object.freeze({
            name: "id",
            value: 'a;b="c" €\r\n',
            maxAge: 0,
            expires: new Date("2026-11-26T22:00:00.000Z"),
            domain: "example.com",
            path: "/a b",
            isSecure: true,
            isHttpOnly: true,
            sameSite: "none",
            isPartitioned: true,
        } as const);
        const value = formatSetCookieHeader(cookie)!;

        expect(value).toContain("Expires=Thu, 26 Nov 2026 22:00:00 GMT");
        expect(value).not.toContain("\n");
        expect(parseSetCookieHeader(value)).toEqual(cookie);
    });

    it("writes the pair alone", () => {
        expect(formatSetCookieHeader({ name: "a", value: "" })).toBe("a=");
    });

    it.each<Partial<FormatSetCookieHeaderArgumentsType>>([
        { name: "" },
        { name: "a b" },
        { name: "a\r\n" },
        { maxAge: 1.5 },
        { maxAge: Number.NaN },
        { expires: new Date("nope") },
        { domain: "a.com; Secure" },
        { domain: "" },
        { path: "x" },
        { path: "/;Domain=a.com" },
        { path: "/\r\n" },
        { sameSite: "none" },
        { isPartitioned: true },
        { name: "__Secure-a" },
        { name: "__Host-a", isSecure: true },
        { name: "__Host-a", isSecure: true, path: "/", domain: "a.com" },
    ])("gives undefined for %o", (change) => {
        expect(
            formatSetCookieHeader({ name: "a", value: "1", ...change }),
        ).toBeUndefined();
    });

    it("keeps the name and encoded value within 4096 bytes", () => {
        const write = (value: string) =>
            formatSetCookieHeader({ name: "id", value });

        expect(write("a".repeat(4094))).toBeDefined();
        expect(write("a".repeat(4095))).toBeUndefined();
        // A space takes three bytes when encoded.
        expect(write(" ".repeat(1365))).toBeUndefined();
    });

    it("writes a __Host- cookie", () => {
        expect(
            formatSetCookieHeader({
                name: "__Host-a",
                value: "1",
                path: "/",
                isSecure: true,
            }),
        ).toBe("__Host-a=1; Path=/; Secure");
    });

    it("refuses a __Host- cookie that is not secure", () => {
        expect(
            formatSetCookieHeader({ name: "__Host-a", value: "1", path: "/" }),
        ).toBeUndefined();
    });
});
