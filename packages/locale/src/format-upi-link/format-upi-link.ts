import { isUpiId } from "@sgx4u/validate";
import { toPaise } from "../utils/to-paise.util.js";
import type { FormatUpiLinkArgumentsType } from "./format-upi-link.type.js";

/**
 * Writes the `upi://pay` link of a payment, to open or to put in a QR code.
 *
 * The names follow NPCI's UPI Linking Specifications 1.6. The currency is
 * `INR`, and a space is written as `%20`, not `+`. An empty note or reference
 * is left out. A payee name, note or reference that is the word `null`, in any
 * case, is written as it is, but `parseUpiLink` reads it as absent.
 *
 * A UPI ID of another shape, a blank payee name, an amount that is not above
 * zero or is a trillion rupees or more, a merchant code that is not four
 * digits and text with half of a character pair give `undefined`. The link
 * does not show that the UPI ID exists. Nothing throws.
 *
 * @example
 * formatUpiLink({ payeeAddress: "shop@okaxis", payeeName: "Tea Shop", amount: 40 })
 * // "upi://pay?pa=shop@okaxis&pn=Tea%20Shop&am=40.00&cu=INR"
 * formatUpiLink({ payeeAddress: "shop", payeeName: "Tea Shop" }) // undefined
 * @see {@link parseUpiLink} Reads a link back.
 */
export function formatUpiLink({
    payeeAddress,
    payeeName,
    amount,
    note,
    reference,
    merchantCode,
}: FormatUpiLinkArgumentsType): string | undefined {
    const written = amount === undefined ? undefined : formatAmount(amount);
    if (
        !isUpiId(payeeAddress) ||
        payeeName.trim() === "" ||
        (amount !== undefined && written === undefined) ||
        (merchantCode !== undefined && !/^\d{4}$/.test(merchantCode)) ||
        /\p{Surrogate}/u.test(`${payeeName}\n${note}\n${reference}`)
    ) {
        return undefined;
    }

    const fields = [
        ["pn", payeeName],
        ["mc", merchantCode],
        ["tr", reference],
        ["tn", note],
        ["am", written],
        ["cu", "INR"],
    ];
    const query = fields
        .filter((field): field is [string, string] => Boolean(field[1]))
        .map(([name, value]) => `&${name}=${encodeURIComponent(value)}`)
        .join("");

    return `upi://pay?pa=${payeeAddress}${query}`;
}

/** Writes an amount with two decimals, when it can be paid. */
function formatAmount(amount: number): string | undefined {
    const paise = toPaise(amount);
    if (!(paise >= 1 && paise < 1e14)) return undefined;

    return (paise / 100).toFixed(2);
}
