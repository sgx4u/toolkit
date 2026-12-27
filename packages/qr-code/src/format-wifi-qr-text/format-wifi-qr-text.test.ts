import { describe, expect, it } from "vitest";
import { formatQrCodeSvg } from "../format-qr-code-svg/format-qr-code-svg.js";
import { formatWifiQrText } from "./format-wifi-qr-text.js";
import type { WifiSecurityType } from "./format-wifi-qr-text.type.js";

describe("formatWifiQrText", () => {
    it("writes a WPA network when there is a password", () => {
        expect(formatWifiQrText({ ssid: "Cafe", password: "secret123" })).toBe(
            "WIFI:T:WPA;S:Cafe;P:secret123;;",
        );
    });

    it.each([undefined, ""])(
        "writes an open network for the password %j",
        (password) => {
            const open = { ssid: "Cafe" };
            const input = password === undefined ? open : { ...open, password };
            expect(formatWifiQrText(input)).toBe("WIFI:T:nopass;S:Cafe;;");
        },
    );

    it("writes WEP with a short password", () => {
        expect(
            formatWifiQrText({
                ssid: "Old",
                password: "abcde",
                security: "wep",
            }),
        ).toBe("WIFI:T:WEP;S:Old;P:abcde;;");
    });

    it("marks a hidden network only", () => {
        expect(formatWifiQrText({ ssid: "a", isHidden: true })).toBe(
            "WIFI:T:nopass;S:a;H:true;;",
        );
        expect(formatWifiQrText({ ssid: "a", isHidden: false })).toBe(
            "WIFI:T:nopass;S:a;;",
        );
    });

    it("escapes the reserved characters in one pass", () => {
        expect(
            formatWifiQrText({
                ssid: String.raw`a\b;c,d:e"f`,
                password: String.raw`\;,:"pass`,
            }),
        ).toBe(String.raw`WIFI:T:WPA;S:a\\b\;c\,d\:e\"f;P:\\\;\,\:\"pass;;`);
    });

    it("keeps spaces and writes other languages and hex names as they are", () => {
        expect(
            formatWifiQrText({ ssid: " कैफ़े ☕ ", password: " pässword " }),
        ).toBe("WIFI:T:WPA;S: कैफ़े ☕ ;P: pässword ;;");
        expect(formatWifiQrText({ ssid: "cafe" })).toBe(
            "WIFI:T:nopass;S:cafe;;",
        );
    });

    it.each(["WPA", "WPA2", "WEP", "nopass", "open", "", "toString", null])(
        "throws for a security of %j",
        (value) => {
            const security = value as WifiSecurityType;
            expect(() =>
                formatWifiQrText({ ssid: "a", password: "1", security }),
            ).toThrow(
                new RangeError(
                    `formatWifiQrText: security must be "wpa", "wep" or "none", received ${JSON.stringify(value)}`,
                ),
            );
        },
    );

    it.each([
        "a".repeat(8),
        "a".repeat(63),
        "0aF9".repeat(16),
        "密".repeat(21),
    ])("takes the WPA password %s", (password) => {
        expect(formatWifiQrText({ ssid: "a", password })).toContain(
            `P:${password};`,
        );
    });

    it.each([
        ["1234567", 7],
        ["g".repeat(64), 64],
        ["a".repeat(65), 65],
        ["é".repeat(32), 64],
        ["密".repeat(22), 66],
    ])("refuses the WPA password %s without printing it", (password, bytes) => {
        expect(() => formatWifiQrText({ ssid: "a", password })).toThrow(
            new RangeError(
                `formatWifiQrText: password must be 8 to 63 bytes of UTF-8 or 64 hex digits, received ${bytes} bytes`,
            ),
        );
    });

    it.each(["wpa", "wep"] as const)("needs a password for %s", (security) => {
        expect(() => formatWifiQrText({ ssid: "a", security })).toThrow(
            new RangeError(
                `formatWifiQrText: password must be given when security is "${security}", received 0 bytes`,
            ),
        );
    });

    it("refuses a password for an open network", () => {
        expect(() =>
            formatWifiQrText({
                ssid: "a",
                password: "hunter22",
                security: "none",
            }),
        ).toThrow(
            new RangeError(
                `formatWifiQrText: password must be omitted when security is "none", received 8 bytes`,
            ),
        );
    });

    it("counts the name in bytes of UTF-8", () => {
        expect(formatWifiQrText({ ssid: "é".repeat(16) })).toContain("é");
        expect(() => formatWifiQrText({ ssid: "é".repeat(17) })).toThrow(
            new RangeError(
                "formatWifiQrText: ssid must be 1 to 32 bytes of UTF-8, received 34 bytes",
            ),
        );
        expect(() => formatWifiQrText({ ssid: "" })).toThrow(
            "received 0 bytes",
        );
    });

    it("gives a text that fits in a QR code at its longest", () => {
        const text = formatWifiQrText({
            ssid: ";".repeat(32),
            password: ";".repeat(63),
            isHidden: true,
        });
        expect(formatQrCodeSvg(text)).toBeDefined();
    });
});
