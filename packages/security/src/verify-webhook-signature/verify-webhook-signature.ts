import { encodeBase64, encodeHex } from "@sgx4u/string";
import { isEqualConstantTime } from "../is-equal-constant-time/is-equal-constant-time.js";
import { getTimeInSeconds } from "../utils/argument.util.js";
import { joinBytes, toBytes } from "../utils/bytes.util.js";
import { computeHmac } from "../utils/hmac.util.js";
import { getWebhookKeys } from "../utils/webhook.util.js";
import type {
    VerifyWebhookSignatureArgumentsType,
    VerifyWebhookSignatureResultType,
    WebhookHeadersType,
} from "./verify-webhook-signature.type.js";

/** What one format reads from the headers. */
type SignedMessageType = {
    /** The text signed before the body. */
    prefix: string;
    /** The signatures the request carries. */
    signatures: string[];
    /** The signed time in seconds, when the format has one. */
    timestamp?: string;
    /** The message id, when the format has one. */
    id?: string;
};

/**
 * Checks that a webhook was sent by someone who knows the signing secret.
 *
 * Every signature of the header is compared in constant time with every
 * secret. A timestamp outside `tolerance` is refused, which limits replays;
 * GitHub has none, so remember the delivery ids you have handled.
 *
 * @throws {RangeError} When there is no secret, a secret is empty, a
 * `"standard"` secret is not Base64, `tolerance` is not a number from 0, `now` is
 * invalid, or the headers are there and `body` is not text or bytes.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await verifyWebhookSignature({ body: "Hello, World!", headers: { "x-hub-signature-256": "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17" }, secret: "It's a Secret to Everybody", format: "github" }) // { isValid: true }
 * await verifyWebhookSignature({ body: "Hello, World!", headers: {}, secret: "It's a Secret to Everybody", format: "github" }) // { isValid: false, reason: "missingHeader" }
 * @see {@link signWebhook} Signs a webhook your app sends.
 * @see {@link verifyHmac} Checks a single HMAC.
 */
export async function verifyWebhookSignature({
    body,
    headers,
    secret,
    format,
    tolerance = 300,
    now,
}: VerifyWebhookSignatureArgumentsType): Promise<VerifyWebhookSignatureResultType> {
    if (!(Number.isFinite(tolerance) && tolerance >= 0)) {
        throw new RangeError(
            `verifyWebhookSignature: tolerance must be a number of seconds from 0, received ${tolerance}`,
        );
    }

    const time = getTimeInSeconds("verifyWebhookSignature", now);
    const keys = getWebhookKeys({
        functionName: "verifyWebhookSignature",
        secret,
        isBase64: format === "standard",
    });
    const message = readMessage(headers, format);
    if (message === undefined) {
        return { isValid: false, reason: "missingHeader" };
    }

    const data = toBytes(body, "verifyWebhookSignature", "body");
    if (!(await hasMatchingSignature(message, data, keys, format))) {
        return { isValid: false, reason: "badSignature" };
    }

    const { timestamp, id } = message;
    if (
        timestamp !== undefined &&
        Math.abs(time - Number(timestamp)) > tolerance
    ) {
        return { isValid: false, reason: "expired" };
    }

    return id === undefined ? { isValid: true } : { isValid: true, id };
}

/** Reads the signed parts of a format, or `undefined` without its headers. */
function readMessage(
    headers: WebhookHeadersType,
    format: VerifyWebhookSignatureArgumentsType["format"],
): SignedMessageType | undefined {
    if (format === "standard") return readStandardMessage(headers);
    if (format === "stripe") return readStripeMessage(headers);
    if (format === "github") {
        const signature = readHeader(headers, "x-hub-signature-256");
        return signature === undefined
            ? undefined
            : { prefix: "", signatures: [signature] };
    }

    const signature = readHeader(headers, "x-slack-signature");
    const timestamp = readHeader(headers, "x-slack-request-timestamp");
    if (signature === undefined || timestamp === undefined) return undefined;

    return {
        prefix: `v0:${timestamp}:`,
        signatures: [signature],
        timestamp,
    };
}

/** Reads a Standard Webhooks request, under `webhook-` or `svix-` names. */
function readStandardMessage(
    headers: WebhookHeadersType,
): SignedMessageType | undefined {
    const name =
        readHeader(headers, "webhook-signature") === undefined
            ? "svix"
            : "webhook";
    const id = readHeader(headers, `${name}-id`);
    const timestamp = readHeader(headers, `${name}-timestamp`);
    const signature = readHeader(headers, `${name}-signature`);
    if (!id || timestamp === undefined || signature === undefined) {
        return undefined;
    }

    return {
        prefix: `${id}.${timestamp}.`,
        signatures: signature.split(" "),
        timestamp,
        id,
    };
}

/** Reads the `t` and `v1` entries of a `Stripe-Signature` header. */
function readStripeMessage(
    headers: WebhookHeadersType,
): SignedMessageType | undefined {
    const header = readHeader(headers, "stripe-signature");
    if (header === undefined) return undefined;

    let timestamp = "";
    const signatures: string[] = [];
    for (const entry of header.split(",")) {
        const [key = "", value = ""] = entry.trim().split("=");
        if (key === "t") timestamp = value;
        if (key === "v1") signatures.push(value);
    }

    return { prefix: `${timestamp}.`, signatures, timestamp };
}

/** Gives one header, matching its name in any case. */
function readHeader(
    headers: WebhookHeadersType,
    name: string,
): string | undefined {
    if (typeof headers.get === "function") {
        return (headers.get(name) as string | null) ?? undefined;
    }

    const entry = Object.entries(headers).find(
        ([key]) => key.toLowerCase() === name,
    );
    const value = entry?.[1] as string | readonly string[] | undefined;

    return typeof value === "string" || value === undefined
        ? value
        : value.join(" ");
}

/** Tells whether any signature of the message was made with any key. */
async function hasMatchingSignature(
    { prefix, signatures, timestamp }: SignedMessageType,
    body: Uint8Array,
    keys: Uint8Array<ArrayBuffer>[],
    format: VerifyWebhookSignatureArgumentsType["format"],
): Promise<boolean> {
    // A signed time is digits only; anything else was not written by a sender.
    if (timestamp !== undefined && !/^\d+$/.test(timestamp)) return false;

    const data = joinBytes(new TextEncoder().encode(prefix), body);
    let isMatched = false;
    for (const secret of keys) {
        const digest = await computeHmac({
            functionName: "verifyWebhookSignature",
            data,
            secret,
            algorithm: "SHA-256",
        });
        const expected = writeSignature(digest, format);
        for (const value of signatures) {
            if (isEqualConstantTime({ value, expected })) isMatched = true;
        }
    }

    return isMatched;
}

/** Writes a digest the way a format puts it in its header. */
function writeSignature(
    digest: Uint8Array,
    format: VerifyWebhookSignatureArgumentsType["format"],
): string {
    if (format === "standard") return `v1,${encodeBase64(digest)}`;
    if (format === "stripe") return encodeHex(digest);
    if (format === "github") return `sha256=${encodeHex(digest)}`;

    return `v0=${encodeHex(digest)}`;
}
