import { describe, expect, it } from "vitest";
import { getClientIpAddress } from "./get-client-ip-address.js";

describe("getClientIpAddress", () => {
    it.each<[string, number, string | undefined]>([
        ["203.0.113.7", 1, "203.0.113.7"],
        ["6.6.6.6, 203.0.113.7:5000, 10.0.0.1", 2, "203.0.113.7"],
        ["::ffff:10.0.0.1", 1, "::ffff:10.0.0.1"],
        ["[2001:db8::1]", 1, "2001:db8::1"],
        ["203.0.113.7", 2, undefined],
        ["unknown", 1, undefined],
        ["999.1.1.1", 1, undefined],
        ["1:2:3", 1, undefined],
        ["[abc]", 1, undefined],
        ["<script>", 1, undefined],
    ])("reads %s behind %i", (value, trustedProxyCount, expected) => {
        expect(
            getClientIpAddress({
                headers: { "x-forwarded-for": value },
                trustedProxyCount,
            }),
        ).toBe(expected);
    });

    it("joins repeated headers and ignores the other one", () => {
        const headers = {
            "x-forwarded-for": ["6.6.6.6", "203.0.113.7"],
            forwarded: "for=1.1.1.1, for=_hidden",
        };

        expect(getClientIpAddress({ headers, trustedProxyCount: 1 })).toBe(
            "203.0.113.7",
        );
        expect(
            getClientIpAddress({
                headers,
                trustedProxyCount: 2,
                headerName: "forwarded",
            }),
        ).toBe("1.1.1.1");
        expect(
            getClientIpAddress({
                headers,
                trustedProxyCount: 1,
                headerName: "forwarded",
            }),
        ).toBeUndefined();
    });

    it.each([0, -1, 1.5, Number.NaN])(
        "gives undefined for %d proxies",
        (trustedProxyCount) => {
            expect(
                getClientIpAddress({
                    headers: { "x-forwarded-for": "1.1.1.1" },
                    trustedProxyCount,
                }),
            ).toBeUndefined();
        },
    );
});
