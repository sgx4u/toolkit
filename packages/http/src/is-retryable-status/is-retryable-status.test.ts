import { describe, expect, it } from "vitest";
import { isRetryableStatus } from "./is-retryable-status.js";

describe("isRetryableStatus", () => {
    it.each([408, 425, 429, 500, 502, 503, 504, 529])(
        "retries %d",
        (status) => {
            expect(isRetryableStatus(status)).toBe(true);
        },
    );

    it.each([200, 301, 400, 401, 403, 404, 409, 501, 0, 429.5, Number.NaN])(
        "does not retry %d",
        (status) => {
            expect(isRetryableStatus(status)).toBe(false);
        },
    );
});
