import { describe, expect, it } from "vitest";
import { getTotpCode } from "./get-totp-code.js";

// The secrets of RFC 4226 and RFC 6238, "12345678901234567890" and longer.
const secret = new TextEncoder().encode("1234567890".repeat(2));
const secrets = {
    "SHA-1": secret,
    "SHA-256": new TextEncoder().encode("1234567890".repeat(4).slice(0, 32)),
    "SHA-512": new TextEncoder().encode("1234567890".repeat(7).slice(0, 64)),
};
// Appendix B of RFC 6238, in seconds.
const times = [59, 1111111109, 1111111111, 1234567890, 2000000000, 20000000000];

describe("getTotpCode", () => {
    it.each([
        [
            "SHA-1",
            [
                "94287082",
                "07081804",
                "14050471",
                "89005924",
                "69279037",
                "65353130",
            ],
        ],
        [
            "SHA-256",
            [
                "46119246",
                "68084774",
                "67062674",
                "91819424",
                "90698825",
                "77737706",
            ],
        ],
        [
            "SHA-512",
            [
                "90693936",
                "25091201",
                "99943326",
                "93441116",
                "38618901",
                "47863826",
            ],
        ],
    ] as const)("matches RFC 6238 with %s", async (algorithm, expected) => {
        const codes = await Promise.all(
            times.map((time) =>
                getTotpCode({
                    secret: secrets[algorithm],
                    now: time * 1000,
                    digits: 8,
                    algorithm,
                }),
            ),
        );

        expect(codes).toEqual(expected);
    });

    it("takes a Date and another period", async () => {
        expect(
            await getTotpCode({ secret, now: new Date(60_000), period: 60 }),
        ).toBe("287082");
    });

    it("uses the current time by default", async () => {
        expect(await getTotpCode({ secret })).toMatch(/^\d{6}$/);
    });

    it.each([
        { now: Number.NaN },
        { now: new Date("x") },
        { now: -1 },
        { period: 0 },
        { period: 1.5 },
    ])("rejects %j", async (wrong) => {
        await expect(getTotpCode({ secret, ...wrong })).rejects.toThrow(
            /^getTotpCode: /,
        );
    });
});
