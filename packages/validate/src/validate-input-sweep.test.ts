import { describe, expect, it } from "vitest";
import * as validateTopic from "./topics/validate.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    getCreditCardBrand: "Hello",
    getParcelCarrier: "Hello",
    isAbaRoutingNumber: "Hello",
    isAlpha: "Hello",
    isAlphanumeric: "Hello",
    isAscii: "Hello",
    isBase32: "Hello",
    isBase64: "Hello",
    isBankCode: { text: "12-34-56", country: "GB" },
    isBic: "Hello",
    isCardExpiry: "Hello",
    isCardSecurityCode: "Hello",
    isBitcoinAddress: "Hello",
    isCountryCode: "Hello",
    isCreditCard: "Hello",
    isCuid: "Hello",
    isCuid2: "Hello",
    isCurrencyCode: "Hello",
    isCusip: "Hello",
    isDataUri: "Hello",
    isE164: "Hello",
    isEan: "Hello",
    isEmail: "Hello",
    isEmoji: "Hello",
    isEthereumAddress: "Hello",
    isFileName: "Hello",
    isFqdn: "Hello",
    isGtin: "Hello",
    isHash: { text: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", algorithm: "md5" },
    isHexColor: "Hello",
    isHexadecimal: "Hello",
    isHslColor: "Hello",
    isIban: "Hello",
    isImei: "Hello",
    isIp: "Hello",
    isIpInRange: { text: "10.1.2.3", range: "10.0.0.0/8" },
    isIpRange: "Hello",
    isIsbn: "Hello",
    isIsin: "Hello",
    isIsoDate: "Hello",
    isIsoDateTime: "Hello",
    isIsoDuration: "Hello",
    isIsoTime: "Hello",
    isIssn: "Hello",
    isJson: "Hello",
    isJwt: "Hello",
    isKsuid: "Hello",
    isLanguageTag: "Hello",
    isLatLong: "Hello",
    isLei: "Hello",
    isLicensePlate: { text: "MH 12 AB 1234", country: "IN" },
    isLuhn: "Hello",
    isMacAddress: "Hello",
    isMailtoUri: "Hello",
    isMimeType: "Hello",
    isMongoObjectId: "Hello",
    isNanoId: "Hello",
    isNationalId: { text: "234123412346", country: "IN" },
    isNumericString: "Hello",
    isPassportNumber: { text: "K1234567", country: "IN" },
    isPort: "Hello",
    isPostalCode: { text: "10001", country: "US" },
    isPublicIp: "Hello",
    isReservedUsername: "Hello",
    isRgbColor: "Hello",
    isSafeRedirectUrl: { text: "/account", origin: "https://example.com" },
    isSafeRelativePath: "Hello",
    isSedol: "Hello",
    isSemVer: "Hello",
    isSlug: "Hello",
    isTaxId: { text: "AAPPV8261K", country: "IN" },
    isTopLevelDomain: "Hello",
    isTrackingNumber: "Hello",
    isUlid: "Hello",
    isUpiId: "Hello",
    isUrl: "Hello",
    isUuid: "Hello",
    isVat: "Hello",
    isVin: "Hello",
    isXid: "Hello",
    listBankCodeCountries: undefined,
    listLicensePlateCountries: undefined,
    listNationalIdCountries: undefined,
    listPassportNumberCountries: undefined,
    listPostalCodeCountries: undefined,
    listTaxIdCountries: undefined,
    listVatCountries: undefined,
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];
const awkwardLocale = "en_US";

/**
 * Optional fields of a free type, which the ordinary argument leaves out. Each
 * entry is a text the function accepts and the awkward values of one field.
 */
const optionalFields: Record<string, [string, string, unknown[]][]> = {
    isCardExpiry: [["12/99", "now", [new Date(Number.NaN), new Date(8.64e15)]]],
    isIsoDateTime: [["2024-01-01T12:30:00Z", "precision", awkwardNumbers]],
    isIsoTime: [["12:30:00", "precision", awkwardNumbers]],
    isSafeRedirectUrl: [
        [
            "https://example.org/a",
            "allowedOrigins",
            [[], ...awkwardTexts.map((text) => [text])],
        ],
    ],
    isTrackingNumber: [["1Z999AA10123456784", "carrier", awkwardTexts]],
    isVat: [["DE136695976", "country", awkwardTexts]],
};

const bareStringFunctions = new Set([
    "isAlpha",
    "isAlphanumeric",
    "isBase64",
    "isCountryCode",
    "isCuid2",
    "isEmail",
    "isFqdn",
    "isGtin",
    "isHexColor",
    "isIp",
    "isIsoDateTime",
    "isIsoTime",
    "isMacAddress",
    "isNanoId",
    "isNumericString",
    "isSemVer",
    "isCardExpiry",
    "isCardSecurityCode",
    "isUrl",
    "isUuid",
    "isVat",
    "isFileName",
    "isTrackingNumber",
]);

const functionNames = Object.entries(validateTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        (name) => {
            const call = (
                validateTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name],
            )) {
                if (
                    argument === undefined &&
                    (name === "listPostalCodeCountries" ||
                        name === "listVatCountries" ||
                        name === "listTaxIdCountries" ||
                        name === "listNationalIdCountries" ||
                        name === "listPassportNumberCountries" ||
                        name === "listLicensePlateCountries" ||
                        name === "listBankCodeCountries")
                ) {
                    call();
                    continue;
                }
                call(argument);
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary, "")];
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value, field)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
        variants.push({ ...ordinary, locale: awkwardLocale });
    }
    if (typeof ordinary === "string" || bareStringFunctions.has(name)) {
        variants.push(...awkwardTexts);
    }
    if (typeof ordinary === "number") {
        variants.push(...awkwardNumbers);
    }
    if (Array.isArray(ordinary)) {
        variants.push([], [""], ["\uD800"], ["x".repeat(10_000)]);
    }

    for (const [text, field, values] of optionalFields[name] ?? []) {
        const base =
            typeof ordinary === "object" ? { ...ordinary, text } : { text };
        for (const value of values) {
            variants.push({ ...base, [field]: value });
        }
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    if (field === "locale") return [awkwardLocale, "", "en_US"];
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
