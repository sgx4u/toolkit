import { describe, expect, it } from "vitest";
import { isCrossSiteRequest } from "./is-cross-site-request.js";

const evil = "https://evil.example";

/** Checks a POST with these headers. */
function check(
    headers: Record<string, string>,
    allowedOrigins?: string[],
): boolean {
    return isCrossSiteRequest({
        method: "POST",
        headers,
        ...(allowedOrigins && { allowedOrigins }),
    });
}

describe("isCrossSiteRequest", () => {
    it.each([
        ["cross-site", true],
        ["same-site", true],
        ["Cross-Site", true],
        ["same-origin", false],
        ["none", false],
    ])("reads Sec-Fetch-Site: %s", (site, result) => {
        expect(check({ "Sec-Fetch-Site": site })).toBe(result);
        expect(check({ "sec-fetch-site": site, origin: evil })).toBe(result);
    });

    it("compares Origin with Host when the browser sends no Sec-Fetch-Site", () => {
        const host = "app.example.com:8080";

        expect(check({ origin: `https://${host}`, host })).toBe(false);
        expect(check({ origin: `http://${host}`, host })).toBe(false);
        expect(check({ origin: `https://${host}`, ":authority": host })).toBe(
            false,
        );
        expect(check({ origin: "https://app.example.com", host })).toBe(true);
        expect(check({ origin: evil, host })).toBe(true);
        expect(check({ origin: "null", host })).toBe(true);
        expect(check({ origin: evil })).toBe(true);
    });

    it("lets a request without both headers through", () => {
        expect(check({})).toBe(false);
        expect(check({ host: "app.example.com" })).toBe(false);
    });

    it("lets the allowed origins through", () => {
        const allowed = ["https://Admin.example.com/"];
        const origin = "https://admin.example.com";

        expect(check({ "sec-fetch-site": "same-site", origin }, allowed)).toBe(
            false,
        );
        expect(check({ origin, host: "a.example" }, allowed)).toBe(false);
        expect(
            check({ "sec-fetch-site": "cross-site", origin: evil }, allowed),
        ).toBe(true);
    });

    it("leaves methods that change nothing alone", () => {
        for (const method of ["GET", "head", "OPTIONS"]) {
            expect(
                isCrossSiteRequest({
                    method,
                    headers: { "sec-fetch-site": "cross-site" },
                }),
            ).toBe(false);
        }
        for (const method of ["DELETE", "patch", "PUT"]) {
            expect(
                isCrossSiteRequest({
                    method,
                    headers: { "sec-fetch-site": "cross-site" },
                }),
            ).toBe(true);
        }
    });

    it("reads a Headers object", () => {
        const request = new Headers({ Origin: evil, Host: "a.example" });

        expect(isCrossSiteRequest({ method: "POST", headers: request })).toBe(
            true,
        );
        expect(
            isCrossSiteRequest({
                method: "POST",
                headers: new Headers({ Origin: evil }),
            }),
        ).toBe(true);
    });

    it("believes Sec-Fetch-Site over a Host equal to Origin", () => {
        expect(
            check({
                "sec-fetch-site": "same-site",
                origin: "https://app.example.com",
                host: "app.example.com",
            }),
        ).toBe(true);
    });
});
