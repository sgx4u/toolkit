import { describe, expect, it } from "vitest";
import { getCorsHeaders } from "./get-cors-headers.js";

const allowedOrigins = Object.freeze(["https://App.example.com/"]);
const origin = "https://app.example.com";

describe("getCorsHeaders", () => {
    it("writes every header for an allowed origin", () => {
        expect(
            getCorsHeaders({
                origin,
                allowedOrigins,
                allowedMethods: ["GET", "DELETE"],
                allowedHeaders: ["Authorization"],
                exposedHeaders: ["ETag"],
                maximumAge: 600,
            }),
        ).toEqual({
            Vary: "Origin",
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Methods": "GET, DELETE",
            "Access-Control-Allow-Headers": "Authorization",
            "Access-Control-Expose-Headers": "ETag",
            "Access-Control-Max-Age": "600",
        });
    });

    it("allows credentials for a listed origin", () => {
        expect(
            getCorsHeaders({
                origin,
                allowedOrigins,
                allowCredentials: true,
            }),
        ).toEqual({
            Vary: "Origin",
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
        });
    });

    it.each([
        undefined,
        null,
        "",
        "null",
        "https://app.example.com.evil.test",
        `${origin}\r\n`,
    ])("gives only Vary for %o", (value) => {
        expect(getCorsHeaders({ origin: value, allowedOrigins })).toEqual({
            Vary: "Origin",
        });
    });

    it("answers any origin with *", () => {
        for (const any of ["*", ["*"]] as const) {
            expect(
                getCorsHeaders({ origin: undefined, allowedOrigins: any }),
            ).toEqual({ "Access-Control-Allow-Origin": "*" });
        }
    });

    it.each([
        { allowedOrigins: "*" as const, allowCredentials: true },
        { allowedMethods: ["GET\r\n"] },
        { allowedHeaders: ["a, b"] },
        { exposedHeaders: [""] },
        { maximumAge: -1 },
        { maximumAge: 1.5 },
    ])("gives undefined for %o", (change) => {
        expect(
            getCorsHeaders({ origin, allowedOrigins, ...change }),
        ).toBeUndefined();
    });
});
