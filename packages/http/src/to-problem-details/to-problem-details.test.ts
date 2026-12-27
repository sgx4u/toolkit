import { describe, expect, it } from "vitest";
import { createFetchClient } from "../create-fetch-client/create-fetch-client.js";
import { HttpError } from "../http-error/http-error.js";
import { toProblemDetails } from "./to-problem-details.js";

describe("toProblemDetails", () => {
    it("adds the members of a plain details object", () => {
        const error = new HttpError({
            status: 403,
            details: {
                balance: 30,
                type: "https://example.com/credit",
                status: 1,
            },
        });

        expect(toProblemDetails(error)).toEqual({
            title: "Forbidden",
            type: "https://example.com/credit",
            balance: 30,
            status: 403,
        });
    });

    it("puts other details in errors", () => {
        const details = Object.freeze([{ field: "name" }]);

        expect(
            toProblemDetails(new HttpError({ status: 422, details })).errors,
        ).toEqual(details);
    });

    it("hides what a server error says", () => {
        const error = new HttpError({
            status: 503,
            message: "db at 10.0.0.1 is down",
            details: { host: "10.0.0.1" },
        });

        expect(toProblemDetails(error)).toEqual({
            title: "Service Unavailable",
            status: 503,
        });
        expect(toProblemDetails("boom")).toEqual({
            title: "Internal Server Error",
            status: 500,
        });
    });

    it.each([401, 404, 503])(
        "hides the answer of another server with status %i",
        async (status) => {
            const api = createFetchClient({
                base: "https://billing.internal/v1",
                maximumAttempts: 1,
                fetch: async () =>
                    Response.json({ trace: "db.ts:42" }, { status }),
            });
            const error = await api({ path: "/users/7" }).catch(
                (reason: unknown) => reason as HttpError,
            );

            expect(error).toMatchObject({
                name: "HttpError",
                status,
                details: { trace: "db.ts:42" },
            });
            expect(toProblemDetails(error)).toEqual({
                title: "Internal Server Error",
                status: 500,
            });
            expect(
                toProblemDetails(new HttpError({ status: 404, cause: error })),
            ).toEqual({ title: "Not Found", status: 404 });
        },
    );

    it("has no title or detail for an unregistered status", () => {
        expect(toProblemDetails(new HttpError({ status: 499 }))).toEqual({
            status: 499,
        });
    });

    it("writes no member for details of null", () => {
        expect(
            toProblemDetails(new HttpError({ status: 404, details: null })),
        ).toEqual({ title: "Not Found", status: 404 });
    });
});
