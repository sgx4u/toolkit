import { encodeBase64 } from "@sgx4u/string";
import { getTimeInSeconds } from "../utils/argument.util.js";
import { joinBytes, toBytes } from "../utils/bytes.util.js";
import { computeHmac } from "../utils/hmac.util.js";
import { getWebhookKeys } from "../utils/webhook.util.js";
import type {
    SignedWebhookHeadersType,
    SignWebhookArgumentsType,
} from "./sign-webhook.type.js";

/**
 * Signs a webhook your app sends, and gives the headers to send with it.
 *
 * The headers follow Standard Webhooks, so a receiver can check them with
 * {@link verifyWebhookSignature} and its `"standard"` format, or with a library
 * for that standard in another language. Give each receiver a secret of its own,
 * such as `whsec_` and 24 random bytes in Base64.
 *
 * @throws {RangeError} When `id` is empty or holds a full stop, a space or
 * another character than visible ASCII, `body` is not text or bytes, there is
 * no secret, a secret is empty or not Base64, or `now` is invalid.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * const body = JSON.stringify({ type: "invoice.paid", invoice: 7 });
 * const headers = await signWebhook({ body, id: "msg_2b1c", secret: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw" });
 * await fetch("https://example.com/hooks", { method: "POST", body, headers: { ...headers, "content-type": "application/json" } });
 * @see {@link verifyWebhookSignature} Checks a webhook that arrives.
 */
export async function signWebhook({
    body,
    id,
    secret,
    now,
}: SignWebhookArgumentsType): Promise<SignedWebhookHeadersType> {
    // The signed text puts full stops between its parts.
    if (typeof id !== "string" || !/^[!-~]+$/.test(id) || id.includes(".")) {
        throw new RangeError(
            `signWebhook: id must be visible ASCII characters without a full stop, received ${JSON.stringify(id)}`,
        );
    }

    const timestamp = String(getTimeInSeconds("signWebhook", now));
    const keys = getWebhookKeys({
        functionName: "signWebhook",
        secret,
        isBase64: true,
    });
    const data = joinBytes(
        new TextEncoder().encode(`${id}.${timestamp}.`),
        toBytes(body, "signWebhook", "body"),
    );
    const signatures = await Promise.all(
        keys.map(async (key) => {
            const digest = await computeHmac({
                functionName: "signWebhook",
                data,
                secret: key,
                algorithm: "SHA-256",
            });

            return `v1,${encodeBase64(digest)}`;
        }),
    );

    return {
        "webhook-id": id,
        "webhook-timestamp": timestamp,
        "webhook-signature": signatures.join(" "),
    };
}
