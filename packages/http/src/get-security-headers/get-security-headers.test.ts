import { describe, expect, it } from "vitest";
import { formatContentSecurityPolicy } from "../format-content-security-policy/format-content-security-policy.js";
import { getSecurityHeaders } from "./get-security-headers.js";

describe("getSecurityHeaders", () => {
    it("protects a page without options", () => {
        expect(getSecurityHeaders()).toEqual({
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
            "X-Frame-Options": "DENY",
            "Strict-Transport-Security": "max-age=31536000",
            "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
        });
    });

    it("writes every option", () => {
        const contentSecurityPolicy = formatContentSecurityPolicy({
            defaultSrc: ["self"],
        })!;

        expect(
            getSecurityHeaders({
                contentSecurityPolicy,
                frames: "same-origin",
                httpsMaximumAge: 60,
                includeSubdomains: true,
                permissions: {
                    camera: ["self", "https://meet.example"],
                    fullscreen: "*",
                    geolocation: undefined,
                },
                referrerPolicy: "no-referrer",
                openerPolicy: "same-origin",
                resourcePolicy: "same-site",
            }),
        ).toEqual({
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
            "Cross-Origin-Opener-Policy": "same-origin",
            "Cross-Origin-Resource-Policy": "same-site",
            "X-Frame-Options": "SAMEORIGIN",
            "Strict-Transport-Security": "max-age=60; includeSubDomains",
            "Permissions-Policy":
                'camera=(self "https://meet.example"), microphone=(), fullscreen=*',
            "Content-Security-Policy": "default-src 'self'",
        });
    });

    it("reads a quoted keyword as the keyword", () => {
        expect(
            getSecurityHeaders({ permissions: { camera: ["'self'"] } })?.[
                "Permissions-Policy"
            ],
        ).toBe("camera=(self), geolocation=(), microphone=()");
    });

    it("leaves a header out when asked", () => {
        const headers = getSecurityHeaders({
            frames: "any",
            httpsMaximumAge: false,
            permissions: {
                camera: undefined,
                geolocation: undefined,
                microphone: undefined,
            },
        });

        expect(Object.keys(headers!)).toEqual([
            "X-Content-Type-Options",
            "Referrer-Policy",
            "Cross-Origin-Opener-Policy",
        ]);
    });

    it.each([
        [{ httpsMaximumAge: -1 }],
        [{ httpsMaximumAge: 1.5 }],
        [{ contentSecurityPolicy: "default-src 'self'\r\nSet-Cookie: a=1" }],
        [{ contentSecurityPolicy: "default-src ‘self’" }],
        [{ contentSecurityPolicy: "img-src https://bücher.example" }],
        [{ permissions: { "camera=*, x": [] } }],
        [{ permissions: { camera: ["https://a.example) x"] } }],
    ])("gives undefined for %j", (options) => {
        expect(getSecurityHeaders(options)).toBeUndefined();
    });
});
