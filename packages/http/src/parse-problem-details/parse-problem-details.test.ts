import { describe, expect, it } from "vitest";
import { parseProblemDetails } from "./parse-problem-details.js";

describe("parseProblemDetails", () => {
    it("keeps standard and extension members", () => {
        expect(
            parseProblemDetails(
                '{"type":"https://example.com/x","status":403,"balance":30}',
            ),
        ).toEqual({ type: "https://example.com/x", status: 403, balance: 30 });
    });

    it("leaves out a member of the wrong kind", () => {
        const body = Object.freeze({ status: "403", title: "No" });

        expect(parseProblemDetails(body)).toEqual({ title: "No" });
    });

    it.each([
        "",
        "<html>",
        "null",
        "[1]",
        "3",
        '{"message":"x"}',
        '{"status":"error"}',
        undefined,
    ])("gives undefined for %o", (body) => {
        expect(parseProblemDetails(body)).toBeUndefined();
    });
});
