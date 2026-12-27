import { describe, expect, it } from "vitest";
import { parseWwwAuthenticateHeader } from "./parse-www-authenticate-header.js";

describe("parseWwwAuthenticateHeader", () => {
    it("reads the parameters of a challenge", () => {
        expect(
            parseWwwAuthenticateHeader(
                'Bearer error="invalid_token", resource_metadata="https://a.com/x"',
            ),
        ).toEqual([
            {
                scheme: "bearer",
                parameters: {
                    error: "invalid_token",
                    resource_metadata: "https://a.com/x",
                },
            },
        ]);
    });

    it("reads several challenges in order", () => {
        expect(
            parseWwwAuthenticateHeader(
                'Basic realm="a", charset="UTF-8", Bearer realm="b"',
            ),
        ).toEqual([
            {
                scheme: "basic",
                parameters: { realm: "a", charset: "UTF-8" },
            },
            { scheme: "bearer", parameters: { realm: "b" } },
        ]);
    });

    it("keeps commas, = and escaped quotes of a quoted value", () => {
        expect(
            parseWwwAuthenticateHeader(
                'Digest realm="a, b=c \\"d\\", Basic", qop="auth,auth-int"',
            ),
        ).toEqual([
            {
                scheme: "digest",
                parameters: {
                    realm: 'a, b=c "d", Basic',
                    qop: "auth,auth-int",
                },
            },
        ]);
    });

    it("reads a scheme alone and a single credential", () => {
        expect(
            parseWwwAuthenticateHeader("Negotiate, NTLM TlRMTVNTUAAC+/8="),
        ).toEqual([
            { scheme: "negotiate", parameters: {} },
            { scheme: "ntlm", token: "TlRMTVNTUAAC+/8=", parameters: {} },
        ]);
    });

    it("lowercases names, keeps the first of a name and allows spaces around =", () => {
        expect(
            parseWwwAuthenticateHeader(
                'BEARER Realm = "A" , realm="b",, Scope=read',
            ),
        ).toEqual([
            { scheme: "bearer", parameters: { realm: "A", scope: "read" } },
        ]);
    });

    it("reads an unquoted value that is not a token", () => {
        expect(
            parseWwwAuthenticateHeader(
                "Bearer resource_metadata=https://a.com/x",
            )[0]?.parameters,
        ).toEqual({ resource_metadata: "https://a.com/x" });
    });

    it.each([
        ['realm="a"', []],
        ["", []],
        [" , ,", []],
        ['"Basic"', []],
        [
            'Basic realm="a" charset="b", title="c"',
            [{ scheme: "basic", parameters: { title: "c" } }],
        ],
        [
            'Basic title="c", realm="a',
            [{ scheme: "basic", parameters: { title: "c" } }],
        ],
        [
            "NTLM abc=, realm=x",
            [{ scheme: "ntlm", token: "abc=", parameters: {} }],
        ],
        ["Bearer a b", [{ scheme: "bearer", parameters: {} }]],
    ])("skips the malformed parts of %o", (header, expected) => {
        expect(parseWwwAuthenticateHeader(header)).toEqual(expected);
    });

    it("keeps a parameter named __proto__ as its own key", () => {
        const [challenge] = parseWwwAuthenticateHeader("Bearer __proto__=a");

        expect(Object.keys(challenge!.parameters)).toEqual(["__proto__"]);
    });

    it("reads a quoted value of a million escapes", () => {
        const [challenge] = parseWwwAuthenticateHeader(
            `Bearer a="${"\\b".repeat(1_000_000)}"`,
        );

        expect(challenge?.parameters.a).toBe("b".repeat(1_000_000));
    });
});
