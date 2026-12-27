/**
 * How a Wi-Fi network is protected: `"wpa"` for WPA, WPA2 and mixed
 * WPA2/WPA3, `"wep"` for WEP and `"none"` for an open network.
 */
export type WifiSecurityType = "wpa" | "wep" | "none";

/** Arguments of `formatWifiQrText`. */
export type FormatWifiQrTextArgumentsType = {
    /**
     * The name of the network, from 1 to 32 bytes of UTF-8. Spaces at either
     * end are kept.
     */
    ssid: string;
    /**
     * The password of the network. For `"wpa"` it is 8 to 63 bytes of UTF-8
     * or 64 hex digits, so a letter outside ASCII counts as 2 bytes or more.
     * For `"wep"` any length is taken. Spaces at either end are kept, and an
     * empty password is read as omitted.
     */
    password?: string;
    /**
     * `"wpa"` and `"wep"` need a password, and `"none"` takes none.
     *
     * @defaultValue `"wpa"` with a password, else `"none"`
     */
    security?: WifiSecurityType;
    /**
     * Whether the network does not announce its name.
     *
     * @defaultValue `false`
     */
    isHidden?: boolean;
};
