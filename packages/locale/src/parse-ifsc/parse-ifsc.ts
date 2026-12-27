import { isBankCode } from "@sgx4u/validate";
import type { ParsedIfscType } from "./parse-ifsc.type.js";

/**
 * Reads an Indian Financial System Code into its bank and branch codes.
 *
 * Letter case and spaces around the text do not matter. Text that is not four
 * letters, the digit `0` and six letters or digits gives `undefined`. A
 * result does not show that the branch exists. Nothing throws.
 *
 * @example
 * parseIfsc("sbin0001234") // { ifsc: "SBIN0001234", bankCode: "SBIN", branchCode: "001234" }
 * parseIfsc("SBIN1001234") // undefined
 */
export function parseIfsc(text: string): ParsedIfscType | undefined {
    const trimmed = text.trim();
    if (!isBankCode({ text: trimmed, country: "IN" })) return undefined;

    const ifsc = trimmed.toUpperCase();

    return { ifsc, bankCode: ifsc.slice(0, 4), branchCode: ifsc.slice(5) };
}
