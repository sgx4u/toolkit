import { describe, expect, it } from "vitest";
import { verifyTotpCode } from "./verify-totp-code.js";

// The secrets of RFC 4226 and RFC 6238, "12345678901234567890" and longer.
const secret = new TextEncoder().encode("1234567890".repeat(2));
// 287082 is the code of step 1, the seconds 30 to 59.
describe("verifyTotpCode", () => {
    it.each([
        [59_000, 1],
        [29_000, 1],
        [89_000, 1],
        [119_000, undefined],
    ])("accepts one step each way at %i", async (now, step) => {
        expect(await verifyTotpCode({ secret, code: "287082", now })).toBe(
            step,
        );
    });

    it("takes a wider or no window", async () => {
        expect(
            await verifyTotpCode({
                secret,
                code: "287082",
                now: 119_000,
                window: 2,
            }),
        ).toBe(1);
        expect(
            await verifyTotpCode({
                secret,
                code: "287082",
                now: 89_000,
                window: 0,
            }),
        ).toBeUndefined();
    });

    it("ignores white space and refuses other codes", async () => {
        expect(
            await verifyTotpCode({ secret, code: " 287 082 ", now: 59_000 }),
        ).toBe(1);
        for (const code of ["", "287083", "2870820", "abcdef"]) {
            expect(
                await verifyTotpCode({ secret, code, now: 59_000 }),
            ).toBeUndefined();
        }
    });

    it("skips the steps before 1970", async () => {
        expect(await verifyTotpCode({ secret, code: "755224", now: 0 })).toBe(
            0,
        );
    });

    it.each([-1, 1.5, 11, Number.NaN, Number.POSITIVE_INFINITY])(
        "rejects a window of %d",
        async (window) => {
            await expect(
                verifyTotpCode({ secret, code: "1", window }),
            ).rejects.toThrow(/^verifyTotpCode: window/);
        },
    );
});
