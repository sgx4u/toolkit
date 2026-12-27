import { describe, expect, it } from "vitest";
import { decodeJwt } from "./decode-jwt.js";

const part = (text: string): string => Buffer.from(text).toString("base64url");

describe("decodeJwt", () => {
    it("reads the header and the claims", () => {
        const token = `${part('{"alg":"RS256","kid":"k1"}')}.${part('{"sub":"42","name":"Åsa"}')}.c2ln`;

        expect(decodeJwt(token)).toEqual({
            header: { alg: "RS256", kid: "k1" },
            payload: { sub: "42", name: "Åsa" },
        });
    });

    it("reads a token without a signature, which proves nothing", () => {
        expect(decodeJwt(`${part('{"alg":"none"}')}.${part("{}")}.`)).toEqual({
            header: { alg: "none" },
            payload: {},
        });
    });

    it.each([
        "",
        "a.b",
        "a.b.c.d.e",
        "Bearer e30.e30.c2ln",
        "e30.e30.c2ln=",
        "e30.bm90IGpzb24.c2ln",
        "e30.W10.c2ln",
        "e30.bnVsbA.c2ln",
        "MQ.e30.c2ln",
        "e30._w.c2ln",
    ])("gives undefined for %j", (token) => {
        expect(decodeJwt(token)).toBeUndefined();
    });
});
