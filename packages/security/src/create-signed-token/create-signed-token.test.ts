import { describe, expect, it } from "vitest";
import { createSignedToken } from "./create-signed-token.js";

const secret = "a".repeat(32);

describe("createSignedToken", () => {
    it("holds the expiry and the data", async () => {
        const token = await createSignedToken({
            payload: { userId: 42 },
            secret,
            expiresIn: 900,
            now: new Date(0),
        });

        expect(token).toBe(
            "eyJleHAiOjkwMDAwMCwiZGF0YSI6eyJ1c2VySWQiOjQyfX0.YtfwD5TLZlix85yQ25vCfdMzcAqRpNl2JQAtfZjhhWs",
        );
    });

    it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_VALUE])(
        "rejects expiresIn %d",
        async (expiresIn) => {
            await expect(
                createSignedToken({ payload: 1, secret, expiresIn }),
            ).rejects.toThrow(/^createSignedToken: expiresIn/);
        },
    );

    it("rejects data JSON cannot hold", async () => {
        for (const payload of [undefined, () => 1, 1n]) {
            await expect(
                createSignedToken({ payload, secret, expiresIn: 1 }),
            ).rejects.toThrow(
                new RangeError(
                    "createSignedToken: payload must be a value JSON can hold",
                ),
            );
        }
    });

    it("signs as before with an empty context", async () => {
        const token = await createSignedToken({
            payload: { userId: 42 },
            secret,
            expiresIn: 900,
            now: 0,
            context: "",
        });

        expect(token).toBe(
            "eyJleHAiOjkwMDAwMCwiZGF0YSI6eyJ1c2VySWQiOjQyfX0.YtfwD5TLZlix85yQ25vCfdMzcAqRpNl2JQAtfZjhhWs",
        );
    });

    it("signs a context without putting it in the token", async () => {
        const create = (context: string): Promise<string> =>
            createSignedToken({
                payload: 1,
                secret,
                expiresIn: 1,
                now: 0,
                context,
            });
        const [body, signature] = (await create("reset")).split(".");
        const [sameBody, otherSignature] = (await create("session")).split(".");

        expect(sameBody).toBe(body);
        expect(otherSignature).not.toBe(signature);
    });
});
