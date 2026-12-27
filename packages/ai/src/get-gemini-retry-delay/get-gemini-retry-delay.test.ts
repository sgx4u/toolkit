import { describe, expect, it } from "vitest";
import { getGeminiRetryDelay } from "./get-gemini-retry-delay.js";

const info = (retryDelay: unknown) => ({
    "@type": "type.googleapis.com/google.rpc.RetryInfo",
    retryDelay,
});
const quota = (quotaId: unknown) => ({
    "@type": "type.googleapis.com/google.rpc.QuotaFailure",
    violations: [null, { quotaId }],
});
const body = (...details: unknown[]) => ({ error: { details } });

describe("getGeminiRetryDelay", () => {
    it.each([
        [body(info("14s")), 14_000],
        [body(info("14.306944957s")), 14_307],
        [body(quota("PerMinute"), info("2s")), 2000],
        [body(info("14s"), quota("RequestsPerDayPerProject")), undefined],
        [body(info("soon")), undefined],
        [body(info(14)), undefined],
        [body(null), undefined],
        [{ error: { details: "no" } }, undefined],
        [{}, undefined],
        ["14s", undefined],
        [null, undefined],
    ])("reads %j as %s", (input, expected) => {
        expect(getGeminiRetryDelay(input)).toBe(expected);
    });

    const error = body(info("14s"));

    it.each([
        ["body text", JSON.stringify(error)],
        ["an array", [error]],
        ["an SDK error", { status: 429, message: JSON.stringify(error) }],
        [
            "a streamed SDK error",
            {
                status: 429,
                message: `got status: RESOURCE_EXHAUSTED. ${JSON.stringify(error)}`,
            },
        ],
    ])("reads %s", (_, input) => {
        expect(getGeminiRetryDelay(input)).toBe(14_000);
    });
});
