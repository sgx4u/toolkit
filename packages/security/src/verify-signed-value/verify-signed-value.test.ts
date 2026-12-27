import { describe, expect, it } from "vitest";
import { createSignedToken } from "../create-signed-token/create-signed-token.js";
import { signValue } from "../sign-value/sign-value.js";
import { verifySignedValue } from "./verify-signed-value.js";

const secret = "a".repeat(32);
const newSecret = "b".repeat(32);

describe("verifySignedValue", () => {
    it.each(["user:42", "", "a.b.c", "héllo 👋"])(
        "gives %j back",
        async (value) => {
            const signedValue = await signValue({ value, secret });

            expect(await verifySignedValue({ signedValue, secret })).toBe(
                value,
            );
        },
    );

    it("refuses any change", async () => {
        const signed = await signValue({ value: "user:42", secret });
        for (const signedValue of [
            signed.replace("42", "43"),
            signed.slice(0, -1),
            `${signed}x`,
            "user:42",
            "",
            ".",
        ]) {
            expect(
                await verifySignedValue({ signedValue, secret }),
            ).toBeUndefined();
        }
    });

    it("refuses a signature without a dot", async () => {
        expect(
            await verifySignedValue({ signedValue: "abc", secret }),
        ).toBeUndefined();
    });

    it("accepts an old secret only when it is listed", async () => {
        const signedValue = await signValue({ value: "a", secret });

        expect(
            await verifySignedValue({ signedValue, secret: newSecret }),
        ).toBeUndefined();
        expect(
            await verifySignedValue({
                signedValue,
                secret: newSecret,
                oldSecrets: [secret],
            }),
        ).toBe("a");
    });

    it("rejects a short old secret even when the current one matches", async () => {
        const signedValue = await signValue({ value: "a", secret });

        await expect(
            verifySignedValue({ signedValue, secret, oldSecrets: ["x"] }),
        ).rejects.toThrow(/^verifySignedValue: oldSecrets/);
    });

    it("does not accept the body of a signed token", async () => {
        const signedValue = await createSignedToken({
            payload: 1,
            secret,
            expiresIn: 60,
        });

        expect(
            await verifySignedValue({ signedValue, secret }),
        ).toBeUndefined();
    });

    it("needs the same context", async () => {
        const signedValue = await signValue({
            value: "42",
            secret,
            context: "reset",
        });
        const verify = (context?: string): Promise<string | undefined> =>
            verifySignedValue({
                signedValue,
                secret: newSecret,
                oldSecrets: [secret],
                ...(context !== undefined && { context }),
            });

        expect(await verify("reset")).toBe("42");
        expect(await verify("session")).toBeUndefined();
        expect(await verify("")).toBeUndefined();
        expect(await verify()).toBeUndefined();
    });

    it("does not let text move between the context and the value", async () => {
        const signed = await signValue({
            value: "user:42",
            secret,
            context: "ab",
        });
        const signature = signed.slice(signed.lastIndexOf(".") + 1);

        for (const [context, value] of [
            ["a", "buser:42"],
            ["abu", "ser:42"],
            ["", "2:abuser:42"],
        ] as const) {
            expect(
                await verifySignedValue({
                    signedValue: `${value}.${signature}`,
                    secret,
                    context,
                }),
            ).toBeUndefined();
        }
    });

    it("does not accept half a character in place of U+FFFD", async () => {
        const signedValue = await signValue({ value: "a\ufffd", secret });

        expect(await verifySignedValue({ signedValue, secret })).toBe(
            "a\ufffd",
        );
        expect(
            await verifySignedValue({
                signedValue: signedValue.replace("\ufffd", "\ud800"),
                secret,
            }),
        ).toBeUndefined();
    });

    it("does not accept a value signed without a context", async () => {
        const signedValue = await signValue({ value: "a", secret });

        expect(
            await verifySignedValue({ signedValue, secret, context: "c" }),
        ).toBeUndefined();
    });
});
