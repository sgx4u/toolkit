import { describe, expect, it } from "vitest";
import { parseCookieHeader } from "./parse-cookie-header.js";

describe("parseCookieHeader", () => {
    it("reads a browser header", () => {
        expect(
            parseCookieHeader("_ga=GA1.2.3; session=abc==; flag; =x; empty="),
        ).toEqual({ _ga: "GA1.2.3", session: "abc==", empty: "" });
    });

    it("keeps any name as its own property", () => {
        expect(parseCookieHeader("__proto__=1")).toEqual(
            Object.fromEntries([["__proto__", "1"]]),
        );
    });

    it("keeps the first cookie of a name", () => {
        expect(parseCookieHeader("a=1; b=2; a=3")).toEqual({ a: "1", b: "2" });
    });
});
