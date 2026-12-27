import { describe, expect, it } from "vitest";
import { getHotpCode } from "./get-hotp-code.js";

// The secrets of RFC 4226 and RFC 6238, "12345678901234567890" and longer.
const secret = new TextEncoder().encode("1234567890".repeat(2));

describe("getHotpCode", () => {
    it("matches the table of RFC 4226", async () => {
        const codes = await Promise.all(
            Array.from({ length: 10 }, (_, counter) =>
                getHotpCode({ secret, counter }),
            ),
        );

        expect(codes).toEqual([
            "755224",
            "287082",
            "359152",
            "969429",
            "338314",
            "254676",
            "287922",
            "162583",
            "399871",
            "520489",
        ]);
    });

    it("reads a Base32 secret in any case, with spaces", async () => {
        const text = "gezd gnbv gy3t qojq gezd gnbv gy3t qojq";

        expect(await getHotpCode({ secret: text, counter: 1 })).toBe("287082");
    });

    it.each([
        [{ counter: -1 }, /counter must be/],
        [{ counter: 1.5 }, /counter must be/],
        [{ counter: 0, digits: 5 }, /digits must be/],
        [{ counter: 0, digits: 9 }, /digits must be/],
        [{ counter: 0, secret: "not base32!" }, /secret must be Base32 text/],
        [
            { counter: 0, secret: "GEZDGNBV" },
            /secret must be at least 10 bytes, received 5/,
        ],
    ])("rejects %j", async (wrong, message) => {
        await expect(getHotpCode({ secret, ...wrong })).rejects.toThrow(
            message,
        );
    });
});
