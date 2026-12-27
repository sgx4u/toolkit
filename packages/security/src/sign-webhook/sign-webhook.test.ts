import { describe, expect, it } from "vitest";
import { verifyWebhookSignature } from "../verify-webhook-signature/verify-webhook-signature.js";
import { signWebhook } from "./sign-webhook.js";

const secret = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw"; // gitleaks:allow
const now = 1_614_265_330_000;

describe("signWebhook", () => {
    it("gives the headers of the published example", async () => {
        expect(
            await signWebhook({
                body: '{"test": 2432232314}',
                id: "msg_p5jXN8AQM9LWM0D4loKWxJek",
                secret,
                now: new Date(now + 999),
            }),
        ).toEqual({
            "webhook-id": "msg_p5jXN8AQM9LWM0D4loKWxJek",
            "webhook-timestamp": "1614265330",
            "webhook-signature":
                "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=",
        });
    });

    it("is accepted with either secret while one is being changed", async () => {
        const newSecret = "whsec_AAECAwQFBgcICQoLDA0ODxAREhMUFRYX"; // gitleaks:allow
        const body = new TextEncoder().encode("�");
        const headers = await signWebhook({
            body,
            id: "msg_1",
            secret: [newSecret, secret],
        });

        for (const known of [secret, newSecret]) {
            expect(
                await verifyWebhookSignature({
                    body: "�",
                    headers,
                    secret: known,
                    format: "standard",
                }),
            ).toEqual({ isValid: true, id: "msg_1" });
        }
    });

    it.each(["", "a.b", "a b", "a\n", "�"])(
        "rejects for the id %j",
        async (id) => {
            await expect(signWebhook({ body: "", id, secret })).rejects.toThrow(
                new RangeError(
                    `signWebhook: id must be visible ASCII characters without a full stop, received ${JSON.stringify(id)}`,
                ),
            );
        },
    );

    it.each([[[]], [""], ["whsec_"], ["not Base64!"], [[secret, ""]]])(
        "rejects for the secret %j",
        async (wrong) => {
            await expect(
                signWebhook({ body: "", id: "a", secret: wrong }),
            ).rejects.toThrow(
                new RangeError(
                    "signWebhook: secret must be the non-empty signing secret in Base64",
                ),
            );
        },
    );

    it("rejects for a moment that is not valid", async () => {
        await expect(
            signWebhook({ body: "", id: "a", secret, now: Number.NaN }),
        ).rejects.toThrow("signWebhook: now must be a valid moment");
    });
});
