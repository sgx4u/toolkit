import { describe, expect, it } from "vitest";
import { parseForwardedHeader } from "./parse-forwarded-header.js";

describe("parseForwardedHeader", () => {
    it("reads each hop and keeps bad ones", () => {
        expect(
            parseForwardedHeader(
                'For=1.2.3.4;Proto=HTTPS;Host=a.com;by=_p, junk, for=""',
            ),
        ).toEqual([
            { for: "1.2.3.4", proto: "https", host: "a.com", by: "_p" },
            {},
            {},
        ]);
    });

    it("is not fooled by a stray quote", () => {
        expect(parseForwardedHeader('for=", for=10.0.0.1')).toEqual([
            { for: '"' },
            { for: "10.0.0.1" },
        ]);
    });

    it("gives [] for empty text", () => {
        expect(parseForwardedHeader(" ")).toEqual([]);
    });
});
