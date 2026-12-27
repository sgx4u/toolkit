import { encodeBase32 } from "@sgx4u/string";
import { assertWholeNumber } from "../utils/argument.util.js";
import { getOneTimePasswordSecretBytes } from "../utils/one-time-password.util.js";
import type { FormatOneTimePasswordUriArgumentsType } from "./format-one-time-password-uri.type.js";

/**
 * Writes the `otpauth://` URI an authenticator app reads from a QR code.
 *
 * With a `counter` it is a counter-based URI, without one a time-based URI. A
 * setting that has its default is left out, to keep the QR code small. The URI
 * holds the secret, so show it to its owner only and do not log it.
 *
 * @throws {RangeError} When the secret is not Base32 or shorter than 10
 * bytes, `accountName` is empty, a name has a `:`, or a number is out of
 * range.
 *
 * @example
 * formatOneTimePasswordUri({ secret: "JBSWY3DPEHPK3PXP", accountName: "asha@example.com", issuer: "My App" }) // "otpauth://totp/My%20App:asha%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=My%20App"
 * @see {@link createOneTimePasswordSecret} Makes the secret.
 * @see {@link verifyTotpCode} Checks the code the app shows.
 */
export function formatOneTimePasswordUri({
    secret,
    accountName,
    issuer,
    counter,
    period = 30,
    digits = 6,
    algorithm = "SHA-1",
}: FormatOneTimePasswordUriArgumentsType): string {
    const functionName = "formatOneTimePasswordUri";
    const bytes = getOneTimePasswordSecretBytes(functionName, secret);
    assertName("accountName", accountName);
    if (issuer !== undefined) assertName("issuer", issuer);
    assertWholeNumber({
        functionName,
        name: "digits",
        value: digits,
        minimum: 6,
        maximum: 8,
    });
    assertWholeNumber({
        functionName,
        name: "period",
        value: period,
        minimum: 1,
        maximum: Number.MAX_SAFE_INTEGER,
    });
    if (counter !== undefined) {
        assertWholeNumber({
            functionName,
            name: "counter",
            value: counter,
            minimum: 0,
            maximum: Number.MAX_SAFE_INTEGER,
        });
    }

    const parameters = [`secret=${encodeBase32(bytes).replace(/=+$/, "")}`];
    let label = encodeText(accountName);
    if (issuer !== undefined) {
        label = `${encodeText(issuer)}:${label}`;
        parameters.push(`issuer=${encodeText(issuer)}`);
    }

    if (algorithm !== "SHA-1") {
        parameters.push(`algorithm=${algorithm.replace("-", "")}`);
    }

    if (digits !== 6) parameters.push(`digits=${digits}`);
    if (counter !== undefined) parameters.push(`counter=${counter}`);
    else if (period !== 30) parameters.push(`period=${period}`);

    const type = counter === undefined ? "totp" : "hotp";

    return `otpauth://${type}/${label}?${parameters.join("&")}`;
}

/** Rejects an empty name, and a `:`, which separates the issuer in the label. */
function assertName(name: string, value: string): void {
    if (typeof value === "string" && value !== "" && !value.includes(":")) {
        return;
    }

    throw new RangeError(
        `formatOneTimePasswordUri: ${name} must be a non-empty text without ":", received ${typeof value === "string" ? `"${value}"` : typeof value}`,
    );
}

/**
 * Percent-encodes text for the URI. Half of a surrogate pair becomes U+FFFD,
 * where `encodeURIComponent` alone would throw.
 */
function encodeText(text: string): string {
    return encodeURIComponent(
        new TextDecoder().decode(new TextEncoder().encode(text)),
    );
}
