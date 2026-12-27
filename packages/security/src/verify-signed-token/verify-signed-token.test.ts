import { describe, expect, it } from "vitest";
import { createSignedToken } from "../create-signed-token/create-signed-token.js";
import { signValue } from "../sign-value/sign-value.js";
import { verifySignedToken } from "./verify-signed-token.js";

const secret = "a".repeat(32);
const newSecret = "b".repeat(32);
const create = (payload: unknown = { userId: 42 }): Promise<string> =>
    createSignedToken({ payload, secret, expiresIn: 900, now: 0 });

describe("verifySignedToken", () => {
    it.each([{ userId: 42 }, "text", 0, null, [1, "👋"]])(
        "gives %j back",
        async (payload) => {
            const token = await create(payload);

            expect(
                await verifySignedToken({ token, secret, now: 899_999 }),
            ).toEqual({ isValid: true, payload });
        },
    );

    it("expires at the exact moment", async () => {
        expect(
            await verifySignedToken({
                token: await create(),
                secret,
                now: 900_000,
            }),
        ).toEqual({
            isValid: false,
            reason: "expired",
        });
    });

    it("tells a changed token and another secret", async () => {
        const token = await create();
        const failure = { isValid: false, reason: "badSignature" };

        expect(
            await verifySignedToken({ token: `A${token}`, secret, now: 0 }),
        ).toEqual(failure);
        expect(
            await verifySignedToken({ token, secret: newSecret, now: 0 }),
        ).toEqual(failure);
        expect(
            await verifySignedToken({
                token,
                secret: newSecret,
                oldSecrets: [secret],
                now: 0,
            }),
        ).toEqual({
            isValid: true,
            payload: { userId: 42 },
        });
    });

    it.each(["", "abc", "a.b.c"])("finds %j malformed", async (token) => {
        expect(await verifySignedToken({ token, secret })).toEqual({
            isValid: false,
            reason: "malformed",
        });
    });

    it("does not accept a signed value", async () => {
        const token = await signValue({ value: "eyJleHAiOjF9", secret });

        expect(await verifySignedToken({ token, secret, now: 0 })).toEqual({
            isValid: false,
            reason: "badSignature",
        });
    });

    it("rejects a clock that would never expire a token", async () => {
        await expect(
            verifySignedToken({ token: "a.b", secret, now: Number.NaN }),
        ).rejects.toThrow(RangeError);
    });

    it("needs the same context", async () => {
        const token = await createSignedToken({
            payload: 1,
            secret,
            expiresIn: 900,
            now: 0,
            context: "reset",
        });
        const failure = { isValid: false, reason: "badSignature" };

        expect(
            await verifySignedToken({
                token,
                secret: newSecret,
                oldSecrets: [secret],
                context: "reset",
                now: 0,
            }),
        ).toEqual({ isValid: true, payload: 1 });
        expect(await verifySignedToken({ token, secret, now: 0 })).toEqual(
            failure,
        );
        expect(
            await verifySignedToken({
                token,
                secret,
                context: "session",
                now: 0,
            }),
        ).toEqual(failure);
        expect(
            await verifySignedToken({
                token: await create(1),
                secret,
                context: "reset",
                now: 0,
            }),
        ).toEqual(failure);
    });
});
