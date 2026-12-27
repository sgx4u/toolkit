import { describe, expect, it } from "vitest";
import { formatContentSecurityPolicy } from "./format-content-security-policy.js";

describe("formatContentSecurityPolicy", () => {
    it("writes a nonce policy", () => {
        const directives = Object.freeze({
            "default-src": ["'self'"],
            scriptSrc: [
                "sha256-qznLcsROx4GACP2dm0UCKCzCG+HiZ1guq6ZZDob/Tng=",
                "strict-dynamic",
                "https:",
            ],
            requireTrustedTypesFor: ["script"],
            sandbox: [],
            blockAllMixedContent: false,
            reportUri: undefined,
        });

        expect(formatContentSecurityPolicy(directives)).toBe(
            "default-src 'self'; script-src 'sha256-qznLcsROx4GACP2dm0UCKCzCG+HiZ1guq6ZZDob/Tng=' 'strict-dynamic' https:; require-trusted-types-for 'script'; sandbox",
        );
    });

    it.each<[Record<string, string[]>, string]>([
        [
            { scriptSrc: ["trusted-types-eval"] },
            "script-src 'trusted-types-eval'",
        ],
        [{ scriptSrc: ["report-sha256"] }, "script-src 'report-sha256'"],
        [{ scriptSrc: ["report-sha384"] }, "script-src 'report-sha384'"],
        [{ scriptSrc: ["report-sha512"] }, "script-src 'report-sha512'"],
        [
            { scriptSrc: ["unsafe-webtransport-hashes"] },
            "script-src 'unsafe-webtransport-hashes'",
        ],
        [{ webrtc: ["block"] }, "webrtc 'block'"],
        [{ webrtc: ["allow"] }, "webrtc 'allow'"],
        [{ trustedTypes: ["allow", "block"] }, "trusted-types allow block"],
    ])("quotes the keywords of %o", (directives, expected) => {
        expect(formatContentSecurityPolicy(directives)).toBe(expected);
    });

    it("writes nothing for no directive", () => {
        expect(formatContentSecurityPolicy({})).toBe("");
    });

    it.each<Record<string, string[]>>([
        { imgSrc: ["a;b"] },
        { imgSrc: ["a,b"] },
        { imgSrc: ["a b"] },
        { imgSrc: ["a\r\n"] },
        { imgSrc: [""] },
        { imgSrc: ["é.com"] },
        { "img src": ["self"] },
        { "a;b": [] },
        { imgSrc: ["self"], "img-src": ["data:"] },
    ])("gives undefined for %o", (directives) => {
        expect(formatContentSecurityPolicy(directives)).toBeUndefined();
    });

    it("quotes allow and block for webrtc alone", () => {
        expect(
            formatContentSecurityPolicy({
                webrtc: ["block"],
                "trusted-types": ["allow"],
                sandbox: [],
                "object-src": [],
            }),
        ).toBe(
            "webrtc 'block'; trusted-types allow; sandbox; object-src 'none'",
        );
    });
});
