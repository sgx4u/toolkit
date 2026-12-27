import { decodeBase64ToBytes } from "@sgx4u/string";
import { toBytes } from "./bytes.util.js";

/** The arguments of `getWebhookKeys`. */
type GetWebhookKeysArgumentsType = {
    functionName: string;
    secret: string | readonly string[];
    /** Whether a secret is Base64, as in Standard Webhooks, or text. */
    isBase64: boolean;
};

/**
 * Gives the HMAC key of each webhook secret.
 *
 * @throws {RangeError} When there is none, or one is empty or unreadable.
 */
export function getWebhookKeys({
    functionName,
    secret,
    isBase64,
}: GetWebhookKeysArgumentsType): Uint8Array<ArrayBuffer>[] {
    const secrets: readonly unknown[] = Array.isArray(secret)
        ? secret
        : [secret];
    const keys = secrets.map((text) => {
        // An environment variable that is not set is `undefined`.
        if (typeof text !== "string") return undefined;

        return isBase64
            ? decodeBase64ToBytes(text.replace(/^whsec_/, ""))
            : toBytes(text, functionName, "secret");
    });
    if (keys.length === 0 || keys.some((key) => !key?.length)) {
        throw new RangeError(
            `${functionName}: secret must be the non-empty signing secret${isBase64 ? " in Base64" : ""}`,
        );
    }

    return keys as Uint8Array<ArrayBuffer>[];
}
