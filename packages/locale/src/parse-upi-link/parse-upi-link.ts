import { isUpiId } from "@sgx4u/validate";
import type { ParsedUpiLinkType } from "./parse-upi-link.type.js";

const fieldNames: ReadonlySet<string> = new Set([
    "pa",
    "pn",
    "am",
    "tn",
    "tr",
    "mc",
    "cu",
]);

/**
 * Reads the fields of a `upi://pay` link, such as the text of a payment QR
 * code.
 *
 * Spaces around the text and the letter case of `upi://pay` do not matter.
 * Values are percent decoded, and `+` is a space. A field that is empty or
 * `null` is absent, and other fields, such as `mode` and `sign`, are ignored.
 * A signature is not verified.
 *
 * Text that is not such a link, a missing or misshapen UPI ID, a field that is
 * given twice, broken percent encoding, a currency other than `INR` and an
 * amount that is not a plain number above zero, below ten trillion and with at
 * most two decimals give `undefined`. Nothing throws.
 *
 * @example
 * parseUpiLink("upi://pay?pa=shop@okaxis&pn=Tea%20Shop&am=40.00&cu=INR")
 * // { payeeAddress: "shop@okaxis", payeeName: "Tea Shop", amount: 40, note: undefined, reference: undefined, merchantCode: undefined }
 * parseUpiLink("https://example.com") // undefined
 * @see {@link formatUpiLink} Writes a link.
 */
export function parseUpiLink(text: string): ParsedUpiLinkType | undefined {
    const link = /^upi:\/\/pay\/?\?(.*)$/i.exec(text.trim());
    if (link === null) return undefined;

    const fields = readFields(link[1]!);
    const payeeAddress = fields?.get("pa");
    if (
        fields === undefined ||
        payeeAddress === undefined ||
        !isUpiId(payeeAddress) ||
        (fields.get("cu") ?? "INR").toUpperCase() !== "INR"
    ) {
        return undefined;
    }

    const written = fields.get("am");
    const amount = written === undefined ? undefined : readAmount(written);
    if (written !== undefined && amount === undefined) return undefined;

    return {
        payeeAddress,
        payeeName: fields.get("pn"),
        amount,
        note: fields.get("tn"),
        reference: fields.get("tr"),
        merchantCode: fields.get("mc"),
    };
}

/** Reads the known fields of a query that have a value. */
function readFields(query: string): Map<string, string> | undefined {
    const fields = new Map<string, string>();
    for (const pair of query.split("&")) {
        const equals = pair.indexOf("=");
        const name = pair.slice(0, equals);
        if (equals < 0 || !fieldNames.has(name)) continue;

        const value = decodeValue(pair.slice(equals + 1));
        if (value === undefined) return undefined;
        if (value === "" || value.toLowerCase() === "null") continue;
        if (fields.has(name)) return undefined;

        fields.set(name, value);
    }

    return fields;
}

/** Reads an amount of rupees that can be paid. */
function readAmount(text: string): number | undefined {
    if (!/^\d{1,13}(?:\.\d{0,2}0*)?$/.test(text)) return undefined;

    const amount = Number(text);

    return amount > 0 ? amount : undefined;
}

/** Decodes a percent encoded value, in which `+` is a space. */
function decodeValue(value: string): string | undefined {
    try {
        return decodeURIComponent(value.replaceAll("+", " "));
    } catch {
        return undefined;
    }
}
