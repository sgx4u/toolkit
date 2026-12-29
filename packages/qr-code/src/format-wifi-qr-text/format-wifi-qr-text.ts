import type {
    FormatWifiQrTextArgumentsType,
    WifiSecurityType,
} from "./format-wifi-qr-text.type.js";

/**
 * Writes the `WIFI:` text of a network, which a phone camera reads from a QR
 * code and offers to join.
 *
 * Give the result to `formatQrCodeSvg` or `formatQrCodeText`. The characters
 * `\ ; , : "` in the name and the password are escaped with a backslash.
 *
 * A name or password made only of hex digits, such as `"cafe2024"`, is written
 * as it is, without the quotes the ZXing description of the format suggests,
 * so a reader that takes such a value for hex may misread it.
 *
 * A network that accepts only WPA3 is written as `"wpa"` too, so some phones
 * may not join it. Enterprise networks, which ask for a user name, have no
 * form here.
 *
 * @returns Text such as `WIFI:T:WPA;S:Cafe;P:secret123;;`. It holds the
 * password as readable text.
 * @throws {RangeError} When `ssid` is not 1 to 32 bytes of UTF-8, when
 * `security` is not `"wpa"`, `"wep"` or `"none"`, when a `"wpa"` password is
 * not 8 to 63 bytes of UTF-8 or 64 hex digits, when `"wpa"` or `"wep"` has no
 * password, or when `"none"` has one. The message never holds the name or the
 * password.
 * @example
 * formatWifiQrText({ ssid: "Cafe", password: "flat;white" });
 * // "WIFI:T:WPA;S:Cafe;P:flat\\;white;;"
 * @example
 * formatWifiQrText({ ssid: "Library", isHidden: true });
 * // "WIFI:T:nopass;S:Library;H:true;;"
 * @see {@link formatQrCodeSvg}
 * @see {@link formatQrCodeText}
 */
export function formatWifiQrText(input: FormatWifiQrTextArgumentsType): string {
    const {
        ssid,
        password = "",
        security = password === "" ? "none" : "wpa",
        isHidden = false,
    } = input;

    const ssidBytes = new TextEncoder().encode(ssid).length;
    if (ssidBytes < 1 || ssidBytes > 32) {
        throw new RangeError(
            `formatWifiQrText: ssid must be 1 to 32 bytes of UTF-8, received ${ssidBytes} bytes`,
        );
    }
    // A form or a request can send any text.
    if (!["wpa", "wep", "none"].includes(security)) {
        throw new RangeError(
            `formatWifiQrText: security must be "wpa", "wep" or "none", received ${JSON.stringify(security)}`,
        );
    }

    assertPassword(password, security);

    const type = { wpa: "WPA", wep: "WEP", none: "nopass" }[security];
    const secret = security === "none" ? "" : `P:${escapeField(password)};`;
    const hidden = isHidden ? "H:true;" : "";

    return `WIFI:T:${type};S:${escapeField(ssid)};${secret}${hidden};`;
}

/**
 * Throws a `RangeError`, which gives only the length of the password, when the
 * password does not suit the security. The length is in bytes, which is how a
 * network counts it.
 */
function assertPassword(password: string, security: WifiSecurityType): void {
    const length = new TextEncoder().encode(password).length;
    let requirement: string | undefined;
    if (security === "none") {
        if (length > 0) requirement = `omitted when security is "none"`;
    } else if (length === 0) {
        requirement = `given when security is "${security}"`;
    } else if (
        security === "wpa" &&
        !(length >= 8 && length <= 63) &&
        !/^[0-9a-f]{64}$/i.test(password)
    ) {
        requirement = "8 to 63 bytes of UTF-8 or 64 hex digits";
    }

    if (requirement !== undefined) {
        throw new RangeError(
            `formatWifiQrText: password must be ${requirement}, received ${length} bytes`,
        );
    }
}

/** Puts a backslash before each character the `WIFI:` format reserves. */
function escapeField(text: string): string {
    return text.replace(/[\\;,:"]/g, "\\$&");
}
