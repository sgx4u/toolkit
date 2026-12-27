import { describe, expect, it } from "vitest";
import { parseSetCookieHeader } from "./parse-set-cookie-header.js";

describe("parseSetCookieHeader", () => {
    it("reads every attribute", () => {
        expect(
            parseSetCookieHeader(
                "__Host-id=a%3Bb; expires=Thu, 26 Nov 2026 22:00:00 GMT; DOMAIN=.Example.COM; path=/app; samesite=NONE; secure; partitioned",
            ),
        ).toEqual({
            name: "__Host-id",
            value: "a;b",
            expires: new Date("2026-11-26T22:00:00.000Z"),
            domain: "example.com",
            path: "/app",
            sameSite: "none",
            isSecure: true,
            isHttpOnly: false,
            isPartitioned: true,
        });
    });

    it("reads the date PHP writes", () => {
        expect(
            parseSetCookieHeader(
                "a=; Expires=Thu, 01-Jan-1970 00:00:01 GMT",
            )?.expires?.getTime(),
        ).toBe(1000);
    });

    it.each([
        ["Thu, 01-Jan-70 00:00:01 GMT", "1970-01-01T00:00:01.000Z"],
        ["Thu, 1 Jan 1970 00:00:00 GMT", "1970-01-01T00:00:00.000Z"],
        ["Monday, 26-Nov-26 22:00:00 GMT", "2026-11-26T22:00:00.000Z"],
        ["Thu Nov  5 00:00:00 2026", "2026-11-05T00:00:00.000Z"],
    ])("reads the cookie date %j", (date, expected) => {
        expect(parseSetCookieHeader(`a=1; Expires=${date}`)?.expires).toEqual(
            new Date(expected),
        );
    });

    it.each([
        "Sun, 31 Feb 2027 00:00:00 GMT",
        "Thu, 26 Nov 2026 24:00:00 GMT",
        "Thu, 26 Nov 2026 22:60:00 GMT",
        "Thu, 26 Nov 1600 22:00:00 GMT",
        "Thu, 26 Nov 2026",
        "26 22:00:00 2026",
    ])("leaves out the date %j", (date) => {
        expect(
            parseSetCookieHeader(`a=1; Expires=${date}`)?.expires,
        ).toBeUndefined();
    });

    it("leaves out attributes it cannot read", () => {
        expect(
            parseSetCookieHeader(
                "a=1; Max-Age=soon; Expires=never; SameSite=maybe; Path=x; Domain=; Extra",
            ),
        ).toEqual({
            name: "a",
            value: "1",
            isSecure: false,
            isHttpOnly: false,
            isPartitioned: false,
        });
    });

    it.each(["", "a", "=1", "; Secure"])("gives undefined for %o", (value) => {
        expect(parseSetCookieHeader(value)).toBeUndefined();
    });

    it("leaves out a domain that is only a dot", () => {
        expect(parseSetCookieHeader("a=1; Domain=.")).not.toHaveProperty(
            "domain",
        );
    });

    it.each(["Strict", "lax", "NONE"])("reads SameSite=%s", (value) => {
        expect(parseSetCookieHeader(`a=1; SameSite=${value}`)).toMatchObject({
            sameSite: value.toLowerCase(),
        });
    });

    it.each([
        "Thu, 26 Nov 2026 24:00:00 GMT",
        "Thu, 26 Nov 2026 22:60:00 GMT",
        "Thu, 26 Nov 2026 22:00:60 GMT",
        "Thu, 26 2026 22:00:00 GMT",
        "Thu, 26 Nov 22:00:00 GMT",
        "Tue, 30 Feb 2027 22:00:00 GMT",
    ])("leaves out the date %s", (expires) => {
        expect(parseSetCookieHeader(`a=1; Expires=${expires}`)).toEqual(
            parseSetCookieHeader("a=1"),
        );
    });
});
