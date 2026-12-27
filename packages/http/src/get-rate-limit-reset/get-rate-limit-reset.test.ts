import { afterEach, describe, expect, it, vi } from "vitest";
import { getRateLimitReset } from "./get-rate-limit-reset.js";

const now = Date.parse("2026-11-26T22:00:00.000Z");
const epoch = String(now / 1000 + 8);

describe("getRateLimitReset", () => {
    afterEach(() => vi.useRealTimers());

    it.each<[Record<string, string>, number]>([
        [{ "retry-after": "2" }, 2000],
        [{ "retry-after-ms": "250" }, 250],
        [{ "Retry-After": "Thu, 26 Nov 2026 22:00:05 GMT" }, 5000],
        [{ "x-ratelimit-reset-requests": "1s" }, 1000],
        [{ "x-ratelimit-reset-tokens": "2m59.56s" }, 179_560],
        [{ "x-ratelimit-reset-project-tokens": "1h120ms" }, 3_600_120],
        [
            { "anthropic-ratelimit-requests-reset": "2026-11-26T22:00:02Z" },
            2000,
        ],
        [
            { "anthropic-ratelimit-tokens-reset": "2026-11-26T22:00:03.5Z" },
            3500,
        ],
        [
            {
                "anthropic-ratelimit-input-tokens-reset":
                    "2026-11-27T03:30:04+05:30",
            },
            4000,
        ],
        [
            {
                "anthropic-ratelimit-output-tokens-reset":
                    "2026-11-26T21:00:00Z",
            },
            0,
        ],
        [{ "x-ratelimit-remaining": "0", "x-ratelimit-reset": epoch }, 8000],
        [{ ratelimit: '"default";a=0;w=30, "photos";a=0;w=10' }, 30_000],
        [{ ratelimit: "100;r=0;t=12" }, 12_000],
        [{ "x-ratelimit-remaining": "0", "x-ratelimit-reset": "30" }, 30_000],
        [
            {
                "x-ratelimit-remaining": "0",
                "x-ratelimit-reset": String(now + 8000),
            },
            8000,
        ],
        [{ "x-rate-limit-remaining": "0", "x-rate-limit-reset": epoch }, 8000],
        [{ "ratelimit-remaining": "0", "ratelimit-reset": "30" }, 30_000],
        [{ ratelimit: "limit=100, remaining=0, reset=30" }, 30_000],
        [{ "x-ratelimit-reset-after": "1.5" }, 1500],
        [
            {
                "x-ratelimit-remaining": "0",
                "x-ratelimit-reset": "1000000000",
            },
            0,
        ],
        [{ "ratelimit-policy": '"default";q=100;w=30;a=0' }, 30_000],
    ])("reads %o", (headers, expected) => {
        expect(getRateLimitReset({ headers, now })).toBe(expected);
        expect(getRateLimitReset({ headers: new Headers(headers), now })).toBe(
            expected,
        );
    });

    it("keeps the longest wait", () => {
        const headers = Object.freeze({
            "retry-after": "2",
            "x-ratelimit-reset-requests": "1s",
            "x-ratelimit-reset-tokens": "6m0s",
        });
        expect(getRateLimitReset({ headers, now })).toBe(360_000);
    });

    it.each<[Record<string, string>]>([
        [{}],
        [{ "x-ratelimit-remaining": "4", "x-ratelimit-reset": epoch }],
        [{ "x-ratelimit-reset": epoch }],
        [
            {
                "x-ratelimit-remaining-tokens": "149000",
                "x-ratelimit-reset-tokens": "6m0s",
            },
        ],
        [{ "x-ratelimit-reset-requests": "tomorrow" }],
        [{ "x-ratelimit-reset-requests": "1d" }],
        [{ "anthropic-ratelimit-tokens-reset": "not-a-date" }],
        [
            {
                "anthropic-ratelimit-tokens-remaining": "5",
                "anthropic-ratelimit-tokens-reset": "2026-11-26T22:00:02Z",
            },
        ],
        [{ ratelimit: '"default";a=50;w=30' }],
        [{ ratelimit: "@" }],
        [{ ratelimit: "limit=100, remaining=5, reset=30" }],
        [{ "ratelimit-reset": "30" }],
        [{ "ratelimit-remaining": "3", "ratelimit-reset": "30" }],
        [{ "x-ratelimit-remaining": "3", "x-ratelimit-reset-after": "30" }],
    ])("gives undefined for %o", (headers) => {
        expect(getRateLimitReset({ headers, now })).toBeUndefined();
    });

    it("reads a record with a list or a missing value", () => {
        expect(
            getRateLimitReset({
                headers: { "retry-after": ["3"], ratelimit: undefined },
            }),
        ).toBe(3000);
    });

    it("uses the clock when now is left out", () => {
        vi.useFakeTimers({ now });
        expect(
            getRateLimitReset({
                headers: {
                    "anthropic-ratelimit-requests-reset":
                        "2026-11-26T22:00:02Z",
                },
            }),
        ).toBe(2000);
    });
});
