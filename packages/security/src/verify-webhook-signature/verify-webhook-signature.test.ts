import { describe, expect, it } from "vitest";
import { verifyWebhookSignature } from "./verify-webhook-signature.js";

// The examples of the Standard Webhooks (Svix), GitHub and Slack documentation.
const standard = {
    format: "standard" as const,
    secret: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw", // gitleaks:allow
    body: '{"test": 2432232314}',
    headers: {
        "webhook-id": "msg_p5jXN8AQM9LWM0D4loKWxJek",
        "webhook-timestamp": "1614265330",
        "webhook-signature": "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=",
    },
    now: 1_614_265_330_000,
};
const github = {
    format: "github" as const,
    secret: "It's a Secret to Everybody",
    body: "Hello, World!",
    headers: {
        "X-Hub-Signature-256":
            "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17",
    },
};
const slack = {
    format: "slack" as const,
    secret: "8f742231b10e8888abcd99yyyzzz85a5", // gitleaks:allow
    body: "token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c",
    headers: {
        "x-slack-request-timestamp": "1531420618",
        "x-slack-signature":
            "v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503",
    },
    now: 1_531_420_618_000,
};
// Stripe publishes the header format and no full example, so the signature is
// computed here as its documentation describes.
const stripeSecret = "whsec_test_only"; // gitleaks:allow
const stripeSignature =
    "705c3da053a344e8651302ec031c38ab2586c13524407283ea35d15cd0659284";
const stripe = {
    format: "stripe" as const,
    secret: stripeSecret,
    body: '{"id":"evt_1"}',
    headers: { "stripe-signature": `t=1492774577,v1=${stripeSignature},v0=00` },
    now: 1_492_774_577_000,
};
const id = "msg_p5jXN8AQM9LWM0D4loKWxJek";

describe("verifyWebhookSignature", () => {
    it.each([
        [standard, { isValid: true, id }],
        [github, { isValid: true }],
        [slack, { isValid: true }],
        [stripe, { isValid: true }],
    ])("accepts the $format example", async (given, result) => {
        expect(await verifyWebhookSignature(given)).toEqual(result);
    });

    it.each([standard, github, slack, stripe])(
        "refuses a changed $format body",
        async (given) => {
            expect(
                await verifyWebhookSignature({
                    ...given,
                    body: `${given.body} `,
                }),
            ).toEqual({
                isValid: false,
                reason: "badSignature",
            });
        },
    );

    it.each([standard, github, slack, stripe])(
        "misses the $format headers",
        async (given) => {
            expect(
                await verifyWebhookSignature({ ...given, headers: {} }),
            ).toEqual({
                isValid: false,
                reason: "missingHeader",
            });
        },
    );

    it.each([standard, slack, stripe])(
        "refuses an old or future $format message",
        async (given) => {
            const expired = { isValid: false, reason: "expired" };

            expect(
                await verifyWebhookSignature({
                    ...given,
                    now: given.now + 301_000,
                }),
            ).toEqual(expired);
            expect(
                await verifyWebhookSignature({
                    ...given,
                    now: given.now - 301_000,
                }),
            ).toEqual(expired);
            expect(
                (
                    await verifyWebhookSignature({
                        ...given,
                        now: given.now + 300_000,
                    })
                ).isValid,
            ).toBe(true);
            expect(
                (
                    await verifyWebhookSignature({
                        ...given,
                        now: given.now + 301_000,
                        tolerance: 600,
                    })
                ).isValid,
            ).toBe(true);
        },
    );

    it("refuses a timestamp that is not a number", async () => {
        const headers = { ...standard.headers, "webhook-timestamp": "soon" };

        expect(await verifyWebhookSignature({ ...standard, headers })).toEqual({
            isValid: false,
            reason: "badSignature",
        });
    });

    it("reads a Headers object, svix names and bytes", async () => {
        const headers = new Headers({
            "svix-id": id,
            "svix-timestamp": "1614265330",
            "svix-signature": `v1a,abc v1,wrong ${standard.headers["webhook-signature"]}`,
        });
        const body = new TextEncoder().encode(standard.body);

        expect(
            await verifyWebhookSignature({ ...standard, headers, body }),
        ).toEqual({ isValid: true, id });
        expect(
            await verifyWebhookSignature({
                ...standard,
                headers: new Headers(),
            }),
        ).toEqual({
            isValid: false,
            reason: "missingHeader",
        });
    });

    it("reads a header given as a list", async () => {
        const headers = {
            "stripe-signature": [stripe.headers["stripe-signature"]],
        };

        expect(await verifyWebhookSignature({ ...stripe, headers })).toEqual({
            isValid: true,
        });
    });

    it("tries every secret while one is being changed", async () => {
        expect(
            await verifyWebhookSignature({
                ...github,
                secret: ["new", github.secret],
            }),
        ).toEqual({ isValid: true });
        expect(
            (await verifyWebhookSignature({ ...github, secret: ["new"] }))
                .isValid,
        ).toBe(false);
    });

    it.each([
        { secret: "" },
        { secret: [] },
        { secret: "whsec_***" },
        { tolerance: -1 },
        { tolerance: Number.NaN },
        { tolerance: Number.POSITIVE_INFINITY },
        { now: Number.NaN },
    ])("rejects %j", async (wrong) => {
        await expect(
            verifyWebhookSignature({ ...standard, ...wrong }),
        ).rejects.toThrow(/^verifyWebhookSignature: /);
    });
});
