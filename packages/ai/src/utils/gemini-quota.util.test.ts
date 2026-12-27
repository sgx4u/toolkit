import { describe, expect, it } from "vitest";
import { isDailyQuota } from "./gemini-quota.util.js";

const quota = (quotaId: unknown) => ({
    "@type": "type.googleapis.com/google.rpc.QuotaFailure",
    violations: [null, { quotaId }],
});

describe("isDailyQuota", () => {
    it.each([
        [[quota("RequestsPerDayPerProject")], true],
        [[null, quota("PerDay")], true],
        [[quota("RequestsPerMinute")], false],
        [[quota(1)], false],
        [[{ "@type": "type.googleapis.com/google.rpc.QuotaFailure" }], false],
        ["PerDay", false],
    ])("reads %j as %s", (details, expected) => {
        expect(isDailyQuota(details)).toBe(expected);
    });
});
