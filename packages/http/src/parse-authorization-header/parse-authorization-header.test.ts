import { describe, expect, it } from "vitest";
import { parseAuthorizationHeader } from "./parse-authorization-header.js";

describe("parseAuthorizationHeader", () => {
    it("decodes Basic as UTF-8 and splits at the first :", () => {
        const token = Buffer.from("jürgen:a:b").toString("base64");

        expect(parseAuthorizationHeader(`BASIC ${token}`)).toEqual({
            scheme: "basic",
            parameters: {},
            token,
            username: "jürgen",
            password: "a:b",
        });
    });

    it("reads parameters and a scheme alone", () => {
        expect(
            parseAuthorizationHeader('Digest username="a, b", nc=00000001'),
        ).toEqual({
            scheme: "digest",
            parameters: { username: "a, b", nc: "00000001" },
        });
        expect(parseAuthorizationHeader("Negotiate")).toEqual({
            scheme: "negotiate",
            parameters: {},
        });
    });

    it("reads a bearer token with |", () => {
        expect(parseAuthorizationHeader("Bearer 1|abc")?.token).toBe("1|abc");
    });

    it.each([
        "",
        "Bearer",
        "Bearer a b",
        "Basic",
        "Basic !!!",
        "Basic YWRh",
        "Token a b",
        "a=b c",
    ])("gives undefined for %o", (value) => {
        expect(parseAuthorizationHeader(value)).toBeUndefined();
    });
});
