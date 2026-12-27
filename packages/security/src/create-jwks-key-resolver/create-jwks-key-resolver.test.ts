// eslint-disable-next-line no-restricted-imports -- Node makes the keys and checks the result as a second implementation
import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signJwt } from "../sign-jwt/sign-jwt.js";
import type { JwkType } from "../types/jwt.type.js";
import { verifyJwt } from "../verify-jwt/verify-jwt.js";
import { createJwksKeyResolver } from "./create-jwks-key-resolver.js";

const url = "https://id.example.com/jwks";
const makeKey = (kid: string): JwkType => ({
    ...(generateKeyPairSync("ec", { namedCurve: "P-256" }).publicKey.export({
        format: "jwk",
    }) as JwkType),
    kid,
});
const first = makeKey("a");
const second = makeKey("b");
const header = (kid?: string) => ({ alg: "ES256", ...(kid && { kid }) });

/** An issuer whose answer can change, and which counts its requests. */
function createIssuer(initial: unknown) {
    const issuer = {
        answer: initial,
        status: 200,
        fetch: vi.fn(async () =>
            Response.json(issuer.answer, { status: issuer.status }),
        ),
    };

    return issuer;
}

describe("createJwksKeyResolver", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it("fetches once for calls at one time and for later ones", async () => {
        const issuer = createIssuer({ keys: [first, second] });
        const resolve = createJwksKeyResolver({ url, fetch: issuer.fetch });

        expect(
            await Promise.all([resolve(header("a")), resolve(header("b"))]),
        ).toEqual([first, second]);
        vi.advanceTimersByTime(599_999);
        expect(await resolve(header("a"))).toEqual(first);
        expect(issuer.fetch).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(1);
        issuer.answer = { keys: [second] };
        expect(await resolve(header("a"))).toBeUndefined();
        expect(issuer.fetch).toHaveBeenCalledTimes(2);
    });

    it("asks again for an unknown key, once in the cooldown", async () => {
        const issuer = createIssuer({ keys: [first] });
        const resolve = createJwksKeyResolver({ url, fetch: issuer.fetch });
        await resolve(header("a"));
        issuer.answer = { keys: [first, second] };

        expect(await resolve(header("b"))).toBeUndefined();
        vi.advanceTimersByTime(30_000);
        expect(await resolve(header("b"))).toEqual(second);
        expect(await resolve(header("made-up"))).toBeUndefined();
        expect(issuer.fetch).toHaveBeenCalledTimes(2);
    });

    it("takes a key without an id only when it is the only one", async () => {
        const encryption = { ...makeKey("c"), use: "enc" };
        const other = { ...makeKey("d"), alg: "ES384" };
        const shared = { kty: "oct", k: "AAAA", kid: "e" };
        const issuer = createIssuer({
            keys: [null, encryption, other, shared, first],
        });
        const resolve = createJwksKeyResolver({
            url,
            fetch: issuer.fetch,
            cooldown: 0,
        });

        expect(await resolve(header())).toEqual(first);
        for (const kid of ["c", "d", "e"]) {
            expect(await resolve(header(kid))).toBeUndefined();
        }
        expect(await resolve({ alg: "HS256", kid: "e" })).toBeUndefined();
        issuer.answer = { keys: [first, second] };
        await resolve(header("none"));
        expect(await resolve(header())).toBeUndefined();
    });

    it("takes a key that is marked for signatures", async () => {
        const marked = { ...first, use: "sig", alg: "ES256" };
        const issuer = createIssuer({ keys: [marked] });
        const resolve = createJwksKeyResolver({ url, fetch: issuer.fetch });

        expect(await resolve(header("a"))).toEqual(marked);
    });

    it("rejects when the keys cannot be fetched, and recovers", async () => {
        const issuer = createIssuer({ keys: [first] });
        issuer.status = 404;
        const resolve = createJwksKeyResolver({ url, fetch: issuer.fetch });

        await expect(resolve(header("a"))).rejects.toThrow("404");
        await expect(resolve(header("a"))).rejects.toThrow("404");
        expect(issuer.fetch).toHaveBeenCalledTimes(1);
        issuer.status = 200;
        issuer.answer = {};
        vi.advanceTimersByTime(5000);
        await expect(resolve(header("a"))).rejects.toThrow("a list in keys");
        issuer.answer = { keys: [first] };
        vi.advanceTimersByTime(5000);
        expect(await resolve(header("a"))).toEqual(first);
    });

    it("does not flood a failing issuer with made-up ids", async () => {
        const issuer = createIssuer({ keys: [first] });
        const resolve = createJwksKeyResolver({ url, fetch: issuer.fetch });
        await resolve(header("a"));
        vi.advanceTimersByTime(30_000);
        issuer.status = 404;

        for (let index = 0; index < 10; index += 1) {
            await expect(resolve(header(`made-up-${index}`))).rejects.toThrow();
        }
        expect(issuer.fetch).toHaveBeenCalledTimes(2);
        expect(await resolve(header("a"))).toEqual(first);
    });

    it("does not wait as long as a busy issuer asks for", async () => {
        const fetch = vi.fn(
            async () =>
                new Response("", {
                    status: 503,
                    headers: { "retry-after": "20" },
                }),
        );
        const resolve = createJwksKeyResolver({ url, fetch, timeout: 1000 });
        const started = Date.now();
        const result = expect(resolve(header("a"))).rejects.toThrow("503");
        await vi.runAllTimersAsync();
        await result;

        expect(Date.now() - started).toBeLessThan(4000);
    });

    it("reads EdDSA and Ed25519 as one algorithm", async () => {
        const key = { kty: "OKP", crv: "Ed25519", alg: "EdDSA", x: "AA" };
        const { fetch } = createIssuer({ keys: [key] });
        const resolve = createJwksKeyResolver({ url, fetch });

        expect(await resolve({ alg: "Ed25519" })).toEqual(key);
    });

    it.each([
        "http://id.example.com/jwks",
        "HTTP://id.example.com/jwks",
        "http://localhost.example.com/jwks",
        "http://127.0.0.1.example.com/jwks",
        "http://10.0.0.5/jwks",
    ])("refuses %s", (address) => {
        expect(() => createJwksKeyResolver({ url: address })).toThrow(
            RangeError,
        );
    });

    it("does not show a password or a query of a refused address", () => {
        expect(() =>
            createJwksKeyResolver({
                url: "http://user:password@id.example.com/jwks?key=1",
            }),
        ).toThrow(
            "createJwksKeyResolver: url must be an https address, or http on localhost, received http://id.example.com",
        );
    });

    it.each([
        "http://localhost:8080/jwks",
        "http://id.localhost/jwks",
        "http://127.0.0.1:8080/jwks",
        "http://[::1]:8080/jwks",
    ])("takes %s", async (address) => {
        const { fetch } = createIssuer({ keys: [first] });
        const resolve = createJwksKeyResolver({ url: address, fetch });

        expect(await resolve(header("a"))).toEqual(first);
    });

    it("does not follow a redirect", async () => {
        const fetch = vi.fn(async (_url: string, init: RequestInit) =>
            init.redirect === "manual"
                ? new Response(null, {
                      status: 302,
                      headers: { location: "http://id.example.com/jwks" },
                  })
                : Response.json({ keys: [first] }),
        );
        const resolve = createJwksKeyResolver({ url, fetch });

        await expect(resolve(header("a"))).rejects.toThrow("302");
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("works as the key of verifyJwt", async () => {
        vi.useRealTimers();
        const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
        const jwk = {
            ...(pair.publicKey.export({ format: "jwk" }) as JwkType),
            kid: "k",
        };
        const { fetch } = createIssuer({ keys: [jwk] });
        const token = await signJwt({
            payload: { iss: "i", aud: "x" },
            key: pair.privateKey.export({ format: "jwk" }) as JwkType,
            keyId: "k",
            algorithm: "RS256",
            expiresIn: 60,
        });

        expect(
            await verifyJwt({
                token,
                key: createJwksKeyResolver({ url, fetch }),
                algorithms: ["RS256"],
                issuer: "i",
                audience: "x",
            }),
        ).toMatchObject({ isValid: true });
    });

    it.each([-1, Number.NaN, Infinity])("refuses a time of %s", (value) => {
        expect(() => createJwksKeyResolver({ url, maximumAge: value })).toThrow(
            RangeError,
        );
        expect(() => createJwksKeyResolver({ url, cooldown: value })).toThrow(
            RangeError,
        );
    });
});
